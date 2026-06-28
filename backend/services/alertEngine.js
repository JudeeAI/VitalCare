/**
 * Alert Engine
 * Analyzes a single vitals reading against clinical thresholds and
 * returns an array of alert objects to be persisted (one per abnormal finding).
 *
 * Thresholds (adult ranges, configurable):
 *  BP        Hypertension > 140/90   | Hypotension < 90/60
 *  Pulse     Tachycardia  > 100 bpm  | Bradycardia < 60 bpm
 *  Temp      Fever        > 38°C     | Hypothermia < 35°C
 *  Resp Rate Tachypnea    > 20 bpm   | Bradypnea   < 12 bpm
 *  SpO2      Low Oxygen   < 95%
 */

const THRESHOLDS = {
  bp: { highSys: 140, highDia: 90, lowSys: 90, lowDia: 60 },
  pulse: { high: 100, low: 60 },
  temp: { high: 38, low: 35 },
  resp: { high: 20, low: 12 },
  spo2: { low: 95 },
};

function severityFor(value, warnThreshold, criticalThreshold, direction) {
  // direction: 'above' or 'below'
  if (direction === "above") {
    if (value >= criticalThreshold) return "critical";
    if (value >= warnThreshold) return "warning";
  } else {
    if (value <= criticalThreshold) return "critical";
    if (value <= warnThreshold) return "warning";
  }
  return "normal";
}

function evaluateVitals(vital) {
  const alerts = [];
  const { systolicBP, diastolicBP, pulse, temperature, respiratoryRate, oxygenSaturation } = vital;

  // Blood Pressure
  if (systolicBP > THRESHOLDS.bp.highSys || diastolicBP > THRESHOLDS.bp.highDia) {
    const severity = systolicBP >= 180 || diastolicBP >= 120 ? "critical" : "warning";
    alerts.push({
      alertType: "Hypertension",
      severity,
      message: `Elevated blood pressure ${systolicBP}/${diastolicBP} mmHg`,
    });
  } else if (systolicBP < THRESHOLDS.bp.lowSys || diastolicBP < THRESHOLDS.bp.lowDia) {
    const severity = systolicBP <= 70 || diastolicBP <= 40 ? "critical" : "warning";
    alerts.push({
      alertType: "Hypotension",
      severity,
      message: `Low blood pressure ${systolicBP}/${diastolicBP} mmHg`,
    });
  }

  // Pulse
  if (pulse > THRESHOLDS.pulse.high) {
    alerts.push({
      alertType: "Tachycardia",
      severity: pulse >= 130 ? "critical" : "warning",
      message: `Elevated pulse rate ${pulse} bpm`,
    });
  } else if (pulse < THRESHOLDS.pulse.low) {
    alerts.push({
      alertType: "Bradycardia",
      severity: pulse <= 40 ? "critical" : "warning",
      message: `Low pulse rate ${pulse} bpm`,
    });
  }

  // Temperature
  if (temperature > THRESHOLDS.temp.high) {
    alerts.push({
      alertType: "Fever",
      severity: temperature >= 39.5 ? "critical" : "warning",
      message: `Elevated temperature ${temperature}°C`,
    });
  } else if (temperature < THRESHOLDS.temp.low) {
    alerts.push({
      alertType: "Hypothermia",
      severity: temperature <= 32 ? "critical" : "warning",
      message: `Low temperature ${temperature}°C`,
    });
  }

  // Respiratory Rate
  if (respiratoryRate > THRESHOLDS.resp.high) {
    alerts.push({
      alertType: "Tachypnea",
      severity: respiratoryRate >= 30 ? "critical" : "warning",
      message: `Elevated respiratory rate ${respiratoryRate} breaths/min`,
    });
  } else if (respiratoryRate < THRESHOLDS.resp.low) {
    alerts.push({
      alertType: "Bradypnea",
      severity: respiratoryRate <= 8 ? "critical" : "warning",
      message: `Low respiratory rate ${respiratoryRate} breaths/min`,
    });
  }

  // Oxygen Saturation
  if (oxygenSaturation < THRESHOLDS.spo2.low) {
    alerts.push({
      alertType: "Low Oxygen Saturation",
      severity: oxygenSaturation <= 90 ? "critical" : "warning",
      message: `Low SpO2 ${oxygenSaturation}%`,
    });
  }

  return alerts;
}

module.exports = { evaluateVitals, THRESHOLDS, severityFor };
