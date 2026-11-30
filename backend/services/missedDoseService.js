const Medication = require("../models/Medication");
const DoseLog = require("../models/DoseLog");
const Alert = require("../models/Alert");
const Patient = require("../models/Patient");
const { emitNewAlert, emitDashboardUpdate } = require("./socketService");
const { sendCriticalAlertEmail } = require("./emailService");

/** Minutes after scheduledAt before a pending dose is flagged missed */
const GRACE_MINUTES = 60;

/** How many calendar days ahead to ensure pending dose slots exist */
const LOOKAHEAD_DAYS = 2;

const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Map common nursing frequency codes → daily HH:mm slots.
 * Empty array = PRN / as-needed (never auto-scheduled or auto-missed).
 */
const FREQUENCY_SCHEDULES = {
  OD: ["08:00"],
  QD: ["08:00"],
  "ONCE DAILY": ["08:00"],
  "ONCE A DAY": ["08:00"],
  BID: ["08:00", "20:00"],
  "TWICE DAILY": ["08:00", "20:00"],
  TID: ["08:00", "14:00", "20:00"],
  "THREE TIMES DAILY": ["08:00", "14:00", "20:00"],
  QID: ["08:00", "12:00", "16:00", "20:00"],
  "FOUR TIMES DAILY": ["08:00", "12:00", "16:00", "20:00"],
  Q4H: ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00"],
  Q6H: ["00:00", "06:00", "12:00", "18:00"],
  Q8H: ["06:00", "14:00", "22:00"],
  Q12H: ["08:00", "20:00"],
  PRN: [],
  "AS NEEDED": [],
  "AS REQUIRED": [],
};

function normalizeHHMM(raw) {
  const str = String(raw || "").trim();
  if (!HHMM_REGEX.test(str)) {
    throw new Error(`Invalid schedule time "${str}". Expected HH:mm (00:00–23:59)`);
  }
  return str;
}

function resolveScheduleTimes(frequency, explicitTimes) {
  if (Array.isArray(explicitTimes) && explicitTimes.length > 0) {
    return Array.from(new Set(explicitTimes.map(normalizeHHMM))).sort();
  }
  const key = String(frequency || "")
    .trim()
    .toUpperCase();
  if (FREQUENCY_SCHEDULES[key] !== undefined) return [...FREQUENCY_SCHEDULES[key]];

  // "every N hours"
  const everyMatch = key.match(/EVERY\s+(\d+)\s*H/);
  if (everyMatch) {
    const hours = Number(everyMatch[1]);
    if (hours > 0 && hours <= 24) {
      const times = [];
      for (let h = 0; h < 24; h += hours) {
        times.push(`${String(h).padStart(2, "0")}:00`);
      }
      return times;
    }
  }

  // Default: once daily morning if frequency is free-text
  return ["08:00"];
}

function isPrn(medication) {
  const key = String(medication.frequency || "")
    .trim()
    .toUpperCase();
  return (
    key === "PRN" ||
    key === "AS NEEDED" ||
    key === "AS REQUIRED" ||
    FREQUENCY_SCHEDULES[key]?.length === 0
  );
}

function getWardTimezone() {
  return process.env.WARD_TIMEZONE || "UTC";
}

/**
 * Returns { year, month, day } for `date` in `timeZone`.
 */
function getZonedDateParts(date, timeZone = getWardTimezone()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(new Date(date));
  const map = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = Number(p.value);
  }
  return { year: map.year, month: map.month, day: map.day };
}

/**
 * Converts a wall-clock YYYY-MM-DD + HH:mm in `timeZone` to an exact UTC Date.
 */
function zonedTimeToUtc({ year, month, day }, hhmm, timeZone = getWardTimezone()) {
  const [h, m] = normalizeHHMM(hhmm).split(":").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, h, m, 0, 0);

  // Measure timezone offset at utcGuess using Intl parts
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = fmt.formatToParts(new Date(utcGuess));
  const map = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = Number(p.value);
  }
  const asIfUtc = Date.UTC(
    map.year,
    map.month - 1,
    map.day,
    map.hour === 24 ? 0 : map.hour,
    map.minute,
    map.second
  );
  const offsetMs = asIfUtc - utcGuess;
  return new Date(utcGuess - offsetMs);
}

function startOfDay(date, timeZone = getWardTimezone()) {
  const parts = getZonedDateParts(date, timeZone);
  return zonedTimeToUtc(parts, "00:00", timeZone);
}

function addCalendarDays({ year, month, day }, n) {
  const d = new Date(Date.UTC(year, month - 1, day + n));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

function compareDayParts(a, b) {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

function formatWardDateTime(date, timeZone = getWardTimezone()) {
  return new Date(date).toLocaleString("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Ensure pending DoseLog slots exist for an active scheduled medication
 * from startDate (or today) through LOOKAHEAD_DAYS.
 */
async function ensurePendingDoses(medication, now = new Date()) {
  if (medication.status !== "active" || isPrn(medication)) return [];

  const times = medication.scheduleTimes?.length
    ? medication.scheduleTimes
    : resolveScheduleTimes(medication.frequency);

  if (!times.length) return [];

  const tz = getWardTimezone();
  const todayParts = getZonedDateParts(now, tz);
  const medStartParts = medication.startDate
    ? getZonedDateParts(medication.startDate, tz)
    : todayParts;
  const rangeStartParts = compareDayParts(medStartParts, todayParts) > 0 ? medStartParts : todayParts;
  const rangeEndParts = addCalendarDays(todayParts, LOOKAHEAD_DAYS);

  if (medication.endDate) {
    const endParts = getZonedDateParts(medication.endDate, tz);
    if (compareDayParts(endParts, rangeStartParts) < 0) return [];
  }

  const created = [];
  const actionableFrom = new Date(now.getTime() - GRACE_MINUTES * 60 * 1000);

  for (
    let dayParts = rangeStartParts;
    compareDayParts(dayParts, rangeEndParts) <= 0;
    dayParts = addCalendarDays(dayParts, 1)
  ) {
    if (medication.endDate) {
      const endParts = getZonedDateParts(medication.endDate, tz);
      if (compareDayParts(dayParts, endParts) > 0) break;
    }

    for (const hhmm of times) {
      let scheduledAt;
      try {
        scheduledAt = zonedTimeToUtc(dayParts, hhmm, tz);
      } catch {
        continue;
      }

      if (scheduledAt < new Date(medication.startDate || 0)) continue;
      if (scheduledAt < actionableFrom) continue;

      try {
        const dose = await DoseLog.create({
          medicationId: medication._id,
          patientId: medication.patientId,
          scheduledAt,
          status: "pending",
        });
        created.push(dose);
      } catch (err) {
        if (err.code !== 11000) throw err;
      }
    }
  }

  return created;
}

/**
 * Flip overdue pending doses to missed and raise ward alerts.
 */
async function flagMissedDoses(now = new Date()) {
  const cutoff = new Date(now.getTime() - GRACE_MINUTES * 60 * 1000);

  const overdue = await DoseLog.find({
    status: "pending",
    scheduledAt: { $lt: cutoff },
  }).populate("medicationId", "drugName dose frequency route status");

  const flagged = [];

  for (const dose of overdue) {
    const med = dose.medicationId;
    const patient = await Patient.findById(dose.patientId);

    // Hold orphaned pending doses if med was discontinued or patient discharged/deleted
    if (!med || med.status !== "active" || !patient || patient.status === "discharged") {
      dose.status = "held";
      await dose.save();
      continue;
    }

    // Atomic transition from pending -> missed so concurrent runners cannot double-alert
    const claimed = await DoseLog.findOneAndUpdate(
      { _id: dose._id, status: "pending" },
      { $set: { status: "missed" } },
      { new: true }
    );
    if (!claimed) continue;

    const existing = await Alert.findOne({
      doseLogId: dose._id,
      alertType: "Missed Dose",
      status: { $in: ["open", "acknowledged"] },
    });
    if (existing) {
      flagged.push({ dose: claimed, alert: existing });
      continue;
    }

    const hoursLate = Math.round((now.getTime() - new Date(dose.scheduledAt).getTime()) / 3600000);
    const severity = hoursLate >= 4 ? "critical" : "warning";

    const alert = await Alert.create({
      patientId: dose.patientId,
      medicationId: med._id,
      doseLogId: dose._id,
      alertType: "Missed Dose",
      severity,
      message: `${med.drugName} ${med.dose} (${med.route}) was due at ${formatWardDateTime(
        dose.scheduledAt
      )} (${getWardTimezone()}) and has not been recorded as given.`,
    });

    claimed.alertId = alert._id;
    await claimed.save();

    if (severity === "critical" && patient.status === "active") {
      patient.status = "critical";
      await patient.save();
    }

    emitNewAlert(alert);

    if (severity === "critical") {
      sendCriticalAlertEmail({
        patientName: patient.fullName,
        alertType: alert.alertType,
        message: alert.message,
      });
    }

    flagged.push({ dose: claimed, alert });
  }

  if (flagged.length) {
    emitDashboardUpdate({ type: "missed_doses", count: flagged.length });
  }

  return flagged;
}

/**
 * Full pass used by the interval job and manual trigger:
 * ensure upcoming slots, then flag overdue ones.
 */
async function runMissedDoseCheck(now = new Date()) {
  const active = await Medication.find({ status: "active" });
  for (const med of active) {
    await ensurePendingDoses(med, now);
  }
  const flagged = await flagMissedDoses(now);
  return { ensured: active.length, flagged: flagged.length, details: flagged };
}

module.exports = {
  GRACE_MINUTES,
  FREQUENCY_SCHEDULES,
  resolveScheduleTimes,
  normalizeHHMM,
  isPrn,
  startOfDay,
  zonedTimeToUtc,
  getZonedDateParts,
  ensurePendingDoses,
  flagMissedDoses,
  runMissedDoseCheck,
};
