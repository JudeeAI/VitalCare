/**
 * Simplified Early Warning Score (EWS) — modeled on NEWS2 scoring bands.
 * This is a clinical-decision-SUPPORT tool only; it does not replace
 * professional clinical judgment and should be validated by a qualified
 * clinician before any real-world deployment.
 *
 * Each parameter contributes 0-3 points based on deviation from normal range.
 * Total score maps to a risk band:
 *  - low:    0-4 (with no single parameter scoring 3)
 *  - medium: 5-6 OR any single parameter scoring 3 ("red score" in NEWS2)
 *  - high:   7+
 */

function assertFiniteNumber(value, name) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new Error(`Invalid numeric value for ${name}`);
  }
  return num;
}

function scoreRespiratoryRate(rr) {
  if (rr <= 8) return 3;
  if (rr <= 11) return 1;
  if (rr <= 20) return 0;
  if (rr <= 24) return 2;
  return 3;
}

function scoreOxygenSaturation(spo2) {
  if (spo2 <= 91) return 3;
  if (spo2 <= 93) return 2;
  if (spo2 <= 95) return 1;
  return 0;
}

function scorePulse(pulse) {
  if (pulse <= 40) return 3;
  if (pulse <= 50) return 1;
  if (pulse <= 90) return 0;
  if (pulse <= 110) return 1;
  if (pulse <= 130) return 2;
  return 3;
}

function scoreSystolicBP(sys) {
  if (sys <= 90) return 3;
  if (sys <= 100) return 2;
  if (sys <= 110) return 1;
  if (sys <= 219) return 0;
  return 3;
}

function scoreTemperature(temp) {
  if (temp <= 35.0) return 3;
  if (temp <= 36.0) return 1;
  if (temp <= 38.0) return 0;
  if (temp <= 39.0) return 1;
  if (temp < 39.5) return 2;
  return 3;
}

function calculateEWS(vital) {
  const systolicBP = assertFiniteNumber(vital.systolicBP, "systolicBP");
  const pulse = assertFiniteNumber(vital.pulse, "pulse");
  const temperature = assertFiniteNumber(vital.temperature, "temperature");
  const respiratoryRate = assertFiniteNumber(vital.respiratoryRate, "respiratoryRate");
  const oxygenSaturation = assertFiniteNumber(vital.oxygenSaturation, "oxygenSaturation");

  const breakdown = {
    respiratoryRate: scoreRespiratoryRate(respiratoryRate),
    oxygenSaturation: scoreOxygenSaturation(oxygenSaturation),
    pulse: scorePulse(pulse),
    systolicBP: scoreSystolicBP(systolicBP),
    temperature: scoreTemperature(temperature),
  };

  const componentScores = Object.values(breakdown);
  const score = componentScores.reduce((sum, n) => sum + n, 0);
  const hasExtremeSingleParameter = componentScores.some((s) => s === 3);

  let risk = "low";
  if (score >= 7) {
    risk = "high";
  } else if (score >= 5 || hasExtremeSingleParameter) {
    risk = "medium";
  }

  return { score, risk, hasExtremeSingleParameter, breakdown };
}

/**
 * Generates a plain-language nursing observation summary from a vitals
 * reading and its EWS result. Template-based (no external AI call) so it
 * works offline; can be swapped for an LLM call later if desired.
 */
function generateClinicalInsight(vital, ews) {
  const notes = [];

  if (ews.risk === "high") {
    notes.push(
      "Patient's overall early warning score indicates HIGH risk of clinical deterioration. Increase observation frequency and escalate to senior clinician immediately."
    );
  } else if (ews.risk === "medium") {
    if (ews.score < 5 && ews.hasExtremeSingleParameter) {
      notes.push(
        "Single-parameter extreme score (3 points) detected — MEDIUM clinical risk despite total score below 5. Prompt urgent clinical review and increase observation frequency."
      );
    } else {
      notes.push(
        "Patient's early warning score indicates MEDIUM risk. Consider increasing observation frequency and informing the nurse in charge."
      );
    }
  } else {
    notes.push("Patient's vital signs are within an overall low-risk range.");
  }

  if (vital.oxygenSaturation < 95) {
    notes.push(
      `Oxygen saturation is reduced at ${vital.oxygenSaturation}%; consider supplemental oxygen per protocol.`
    );
  }
  if (vital.temperature > 38) {
    notes.push(`Temperature elevated at ${vital.temperature}°C; monitor for signs of infection.`);
  } else if (vital.temperature < 35) {
    notes.push(`Temperature low at ${vital.temperature}°C; initiate warming and clinical review.`);
  }
  if (vital.systolicBP > 140 || vital.diastolicBP > 90) {
    notes.push(
      `Blood pressure elevated at ${vital.systolicBP}/${vital.diastolicBP} mmHg; recheck and document trend.`
    );
  } else if (vital.systolicBP < 90 || vital.diastolicBP < 60) {
    notes.push(
      `Blood pressure low at ${vital.systolicBP}/${vital.diastolicBP} mmHg; assess perfusion and escalate if symptomatic.`
    );
  }
  if (vital.pulse > 100) {
    notes.push(
      `Pulse elevated at ${vital.pulse} bpm; correlate with patient symptoms and activity level.`
    );
  } else if (vital.pulse < 60) {
    notes.push(`Pulse low at ${vital.pulse} bpm; review medications and cardiac status.`);
  }
  if (vital.respiratoryRate > 20 || vital.respiratoryRate < 12) {
    notes.push(
      `Respiratory rate abnormal at ${vital.respiratoryRate} breaths/min; monitor airway and breathing closely.`
    );
  }

  return notes.join(" ");
}

module.exports = {
  calculateEWS,
  generateClinicalInsight,
  scoreRespiratoryRate,
  scoreOxygenSaturation,
  scorePulse,
  scoreSystolicBP,
  scoreTemperature,
};
