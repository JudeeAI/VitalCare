const test = require("node:test");
const assert = require("node:assert/strict");

const {
  resolveScheduleTimes,
  isPrn,
  zonedTimeToUtc,
  startOfDay,
} = require("../services/missedDoseService");
const { csvEscape, sanitizeFilename, patientsToCSV } = require("../services/reportService");
const { extractSocketToken } = require("../services/socketService");
const Vital = require("../models/Vital");

test("resolveScheduleTimes maps nursing frequency codes and sorts/validates explicit times", () => {
  assert.deepEqual(resolveScheduleTimes("BID"), ["08:00", "20:00"]);
  assert.deepEqual(resolveScheduleTimes("Q6H"), ["00:00", "06:00", "12:00", "18:00"]);
  assert.deepEqual(resolveScheduleTimes("every 8 hours"), ["00:00", "08:00", "16:00"]);
  assert.deepEqual(resolveScheduleTimes("PRN"), []);
  assert.deepEqual(resolveScheduleTimes("custom", ["20:00", "08:00", "08:00"]), ["08:00", "20:00"]);
  assert.throws(() => resolveScheduleTimes("OD", ["25:99"]), /Invalid schedule time/);
});

test("isPrn identifies PRN and as-needed medications", () => {
  assert.equal(isPrn({ frequency: "PRN" }), true);
  assert.equal(isPrn({ frequency: "as needed" }), true);
  assert.equal(isPrn({ frequency: "BID" }), false);
});

test("zonedTimeToUtc and startOfDay respect configured IANA timezones", () => {
  // Africa/Lagos is UTC+1 year-round: 08:00 local == 07:00 UTC
  const utc = zonedTimeToUtc({ year: 2026, month: 11, day: 30 }, "08:00", "Africa/Lagos");
  assert.equal(utc.toISOString(), "2026-11-30T07:00:00.000Z");

  const dayStart = startOfDay(new Date("2026-11-30T00:30:00.000Z"), "Africa/Lagos");
  assert.equal(dayStart.toISOString(), "2026-11-29T23:00:00.000Z");
});

test("csvEscape prevents spreadsheet formula injection and escapes quotes/newlines", () => {
  assert.equal(csvEscape("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
  assert.equal(csvEscape("+234-803-000"), "'+234-803-000");
  assert.equal(csvEscape('Ward "A", Bed 2\r\nNote'), '"Ward ""A"", Bed 2\r\nNote"');
  assert.equal(csvEscape(98.6), "98.6");

  const csv = patientsToCSV([
    {
      fullName: "=HYPERLINK(\"http://evil\")",
      age: 42,
      gender: "female",
      hospitalNumber: "VC-01",
      ward: "Ward 1",
      bedNumber: "B1",
      diagnosis: "Stable",
      phoneNumber: "+2348000000",
      emergencyContact: "Contact",
      dateAdmitted: "2026-11-30T00:00:00.000Z",
      status: "active",
    },
  ]);
  assert.match(csv, /"'=HYPERLINK\(""http:\/\/evil""\)"/);
});

test("sanitizeFilename strips header-breaking characters", () => {
  assert.equal(sanitizeFilename('VC-100"\r\nInjected: 1'), "VC-100-Injected-1");
  assert.equal(sanitizeFilename("   ", "fallback"), "fallback");
});

test("extractSocketToken reads handshake auth, Bearer header, or cookie", () => {
  assert.equal(
    extractSocketToken({ handshake: { auth: { token: "tok-auth" }, headers: {} } }),
    "tok-auth"
  );
  assert.equal(
    extractSocketToken({
      handshake: { auth: {}, headers: { authorization: "Bearer tok-bearer" } },
    }),
    "tok-bearer"
  );
  assert.equal(
    extractSocketToken({
      handshake: { auth: {}, headers: { cookie: "foo=bar; token=tok-cookie" } },
    }),
    "tok-cookie"
  );
  assert.equal(extractSocketToken({ handshake: { auth: {}, headers: {} } }), null);
});

test("Vital Mongoose schema enforces physiological bounds and diastolic < systolic", () => {
  const invalidBp = new Vital({
    patientId: "507f1f77bcf86cd799439011",
    recordedBy: "507f1f77bcf86cd799439012",
    systolicBP: 90,
    diastolicBP: 110,
    pulse: 80,
    temperature: 37,
    respiratoryRate: 16,
    oxygenSaturation: 98,
  });
  const bpErr = invalidBp.validateSync();
  assert.ok(bpErr?.errors?.diastolicBP);

  const invalidSpo2 = new Vital({
    patientId: "507f1f77bcf86cd799439011",
    recordedBy: "507f1f77bcf86cd799439012",
    systolicBP: 120,
    diastolicBP: 80,
    pulse: 80,
    temperature: 37,
    respiratoryRate: 16,
    oxygenSaturation: 150,
  });
  const spo2Err = invalidSpo2.validateSync();
  assert.ok(spo2Err?.errors?.oxygenSaturation);
});
