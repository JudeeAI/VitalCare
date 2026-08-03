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
  Q6H: ["06:00", "12:00", "18:00", "00:00"],
  Q8H: ["06:00", "14:00", "22:00"],
  Q12H: ["08:00", "20:00"],
  PRN: [],
  "AS NEEDED": [],
  "AS REQUIRED": [],
};

function resolveScheduleTimes(frequency, explicitTimes) {
  if (Array.isArray(explicitTimes) && explicitTimes.length > 0) {
    return explicitTimes;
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
  return key === "PRN" || key === "AS NEEDED" || key === "AS REQUIRED" || FREQUENCY_SCHEDULES[key]?.length === 0;
}

function atLocalTime(day, hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(day);
  d.setHours(h, m || 0, 0, 0);
  return d;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

/**
 * Ensure pending DoseLog slots exist for an active scheduled medication
 * from startDate (or today) through LOOKAHEAD_DAYS.
 */
async function ensurePendingDoses(medication) {
  if (medication.status !== "active" || isPrn(medication)) return [];

  const times = medication.scheduleTimes?.length
    ? medication.scheduleTimes
    : resolveScheduleTimes(medication.frequency);

  if (!times.length) return [];

  const today = startOfDay(new Date());
  const medStart = startOfDay(medication.startDate || today);
  const rangeStart = medStart > today ? medStart : today;
  const rangeEnd = addDays(today, LOOKAHEAD_DAYS);

  if (medication.endDate && startOfDay(medication.endDate) < rangeStart) return [];

  const created = [];
  const actionableFrom = new Date(Date.now() - GRACE_MINUTES * 60 * 1000);

  for (let day = new Date(rangeStart); day <= rangeEnd; day = addDays(day, 1)) {
    if (medication.endDate && startOfDay(day) > startOfDay(medication.endDate)) break;

    for (const hhmm of times) {
      const scheduledAt = atLocalTime(day, hhmm);
      // Don't create future slots for times earlier than startDate on the start day
      if (scheduledAt < new Date(medication.startDate || 0)) continue;
      // Don't backfill slots that are already past the grace window (avoids false missed
      // flags when a med is charted mid-day)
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
        // Duplicate key = slot already exists
        if (err.code !== 11000) throw err;
      }
    }
  }

  return created;
}

/**
 * Flip overdue pending doses to missed and raise ward alerts.
 */
async function flagMissedDoses() {
  const cutoff = new Date(Date.now() - GRACE_MINUTES * 60 * 1000);

  const overdue = await DoseLog.find({
    status: "pending",
    scheduledAt: { $lt: cutoff },
  }).populate("medicationId", "drugName dose frequency route status");

  const flagged = [];

  for (const dose of overdue) {
    const med = dose.medicationId;
    if (!med || med.status !== "active") {
      // Hold orphaned pending doses if med was discontinued
      dose.status = "held";
      await dose.save();
      continue;
    }

    dose.status = "missed";
    await dose.save();

    // Avoid duplicate open missed-dose alerts for the same dose
    const existing = await Alert.findOne({
      doseLogId: dose._id,
      alertType: "Missed Dose",
      status: { $in: ["open", "acknowledged"] },
    });
    if (existing) {
      flagged.push({ dose, alert: existing });
      continue;
    }

    const patient = await Patient.findById(dose.patientId);
    const hoursLate = Math.round((Date.now() - new Date(dose.scheduledAt).getTime()) / 3600000);
    const severity = hoursLate >= 4 ? "critical" : "warning";

    const alert = await Alert.create({
      patientId: dose.patientId,
      medicationId: med._id,
      doseLogId: dose._id,
      alertType: "Missed Dose",
      severity,
      message: `${med.drugName} ${med.dose} (${med.route}) was due at ${new Date(dose.scheduledAt).toLocaleString()} and has not been recorded as given.`,
    });

    dose.alertId = alert._id;
    await dose.save();

    emitNewAlert(alert);

    if (severity === "critical" && patient) {
      sendCriticalAlertEmail({
        patientName: patient.fullName,
        alertType: alert.alertType,
        message: alert.message,
      });
    }

    flagged.push({ dose, alert });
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
async function runMissedDoseCheck() {
  const active = await Medication.find({ status: "active" });
  for (const med of active) {
    await ensurePendingDoses(med);
  }
  const flagged = await flagMissedDoses();
  return { ensured: active.length, flagged: flagged.length, details: flagged };
}

module.exports = {
  GRACE_MINUTES,
  FREQUENCY_SCHEDULES,
  resolveScheduleTimes,
  isPrn,
  ensurePendingDoses,
  flagMissedDoses,
  runMissedDoseCheck,
};
