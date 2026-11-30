const test = require("node:test");
const assert = require("node:assert/strict");

const { calculateEWS, generateClinicalInsight } = require("../services/ewsService");
const { evaluateVitals } = require("../services/alertEngine");

test("calculateEWS returns 0 / low risk for normal adult vitals", () => {
  const vital = {
    systolicBP: 120,
    diastolicBP: 78,
    pulse: 72,
    temperature: 36.8,
    respiratoryRate: 16,
    oxygenSaturation: 98,
  };
  const ews = calculateEWS(vital);
  assert.equal(ews.score, 0);
  assert.equal(ews.risk, "low");
  assert.equal(ews.hasExtremeSingleParameter, false);
});

test("calculateEWS escalates single-parameter 3-point score (NEWS2 red score) to medium risk", () => {
  const vital = {
    systolicBP: 120,
    diastolicBP: 78,
    pulse: 75,
    temperature: 36.8,
    respiratoryRate: 16,
    oxygenSaturation: 89, // scores 3 alone
  };
  const ews = calculateEWS(vital);
  assert.equal(ews.score, 3);
  assert.equal(ews.hasExtremeSingleParameter, true);
  assert.equal(ews.risk, "medium");

  const insight = generateClinicalInsight(vital, ews);
  assert.match(insight, /Single-parameter extreme score/i);
  assert.match(insight, /Oxygen saturation is reduced/i);
});

test("calculateEWS flags composite score >= 7 as high risk", () => {
  const vital = {
    systolicBP: 82, // 3
    diastolicBP: 50,
    pulse: 135, // 3
    temperature: 39.6, // 3
    respiratoryRate: 26, // 3
    oxygenSaturation: 90, // 3
  };
  const ews = calculateEWS(vital);
  assert.equal(ews.score, 15);
  assert.equal(ews.risk, "high");
});

test("calculateEWS rejects missing or non-numeric vital parameters", () => {
  assert.throws(
    () =>
      calculateEWS({
        systolicBP: undefined,
        pulse: 80,
        temperature: 37,
        respiratoryRate: 16,
        oxygenSaturation: 98,
      }),
    /Invalid numeric value/
  );
});

test("evaluateVitals classifies warning vs critical thresholds accurately", () => {
  const normalAlerts = evaluateVitals({
    systolicBP: 118,
    diastolicBP: 76,
    pulse: 72,
    temperature: 36.7,
    respiratoryRate: 15,
    oxygenSaturation: 99,
  });
  assert.equal(normalAlerts.length, 0);

  const criticalAlerts = evaluateVitals({
    systolicBP: 185,
    diastolicBP: 122,
    pulse: 135,
    temperature: 39.8,
    respiratoryRate: 32,
    oxygenSaturation: 88,
  });
  assert.equal(criticalAlerts.length, 5);
  assert.ok(criticalAlerts.every((a) => a.severity === "critical"));
});
