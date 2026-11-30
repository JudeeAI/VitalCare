const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-key-for-vitalcare";

const { createApp } = require("../app");
const generateToken = require("../utils/generateToken");
const User = require("../models/User");

const app = createApp();

test("GET /api/health returns 200 ok", async () => {
  const res = await request(app).get("/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: "ok" });
});

test("Protected endpoints reject unauthenticated requests with 401", async () => {
  const res = await request(app).get("/api/patients");
  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
});

test("POST /api/auth/register validates email and password before hitting DB", async () => {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: "", email: "not-an-email", password: "123" });
  assert.equal(res.status, 400);
  assert.equal(res.body.message, "Validation failed");
  assert.equal(res.body.errors.length, 3);
});

test("GET /api/cron/missed-doses requires a configured secret and valid bearer token", async () => {
  const originalSecret = process.env.CRON_SECRET;
  try {
    delete process.env.CRON_SECRET;
    const missing = await request(app).get("/api/cron/missed-doses");
    assert.equal(missing.status, 503);

    process.env.CRON_SECRET = "test-cron-secret";
    const invalid = await request(app)
      .get("/api/cron/missed-doses")
      .set("Authorization", "Bearer wrong-secret");
    assert.equal(invalid.status, 401);
  } finally {
    if (originalSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = originalSecret;
  }
});

test("POST /api/vitals rejects physiologically invalid readings via express-validator", async () => {
  const origFindById = User.findById;
  User.findById = async () => ({
    _id: "507f1f77bcf86cd799439012",
    name: "Test Nurse",
    role: "nurse",
    isActive: true,
  });

  try {
    const token = generateToken("507f1f77bcf86cd799439012", "nurse");
    const res = await request(app)
      .post("/api/vitals")
      .set("Authorization", `Bearer ${token}`)
      .send({
        patientId: "507f1f77bcf86cd799439011",
        systolicBP: 80,
        diastolicBP: 100, // >= systolic
        pulse: -10,
        temperature: 60,
        respiratoryRate: 0,
        oxygenSaturation: 140,
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.message, "Validation failed");
    const fields = res.body.errors.map((e) => e.field);
    assert.ok(fields.includes("diastolicBP"));
    assert.ok(fields.includes("pulse"));
    assert.ok(fields.includes("temperature"));
    assert.ok(fields.includes("respiratoryRate"));
    assert.ok(fields.includes("oxygenSaturation"));
  } finally {
    User.findById = origFindById;
  }
});

test("RBAC blocks student_nurse from admin-only DELETE /api/patients/:id", async () => {
  const origFindById = User.findById;
  User.findById = async () => ({
    _id: "507f1f77bcf86cd799439013",
    name: "Student Nurse",
    role: "student_nurse",
    isActive: true,
  });

  try {
    const token = generateToken("507f1f77bcf86cd799439013", "student_nurse");
    const res = await request(app)
      .delete("/api/patients/507f1f77bcf86cd799439011")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(res.status, 403);
    assert.match(res.body.message, /not permitted/i);
  } finally {
    User.findById = origFindById;
  }
});
