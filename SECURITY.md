# VitalCare — Security Best Practices

This is an educational / clinical-prototype implementation. Before handling
**real patient data**, review both the controls already implemented and the
additional compliance requirements below.

## Controls implemented in this repository
- Passwords hashed with `bcryptjs` (`select: false` on schema, never logged).
- JWT authentication on both REST routes (`protect` middleware) and Socket.IO WebSocket handshakes (`initSocket` middleware).
- Role-based access control (`admin` / `nurse` / `student_nurse`) enforced server-side on all write/delete endpoints.
- Explicit field allowlists on Patient, Vital, Alert, and Medication create/update controllers to prevent mass-assignment tampering.
- `express-validator` input and physiological range validation across auth, patient, vital, alert, and medication routes.
- Spreadsheet formula-injection neutralization (`=`, `+`, `-`, `@`, tab, CR) on CSV exports and filename sanitization on `Content-Disposition` PDF headers.
- `helmet()` HTTP security headers, `express.json({ limit: "100kb" })`, `app.set("trust proxy", 1)`, and `express-rate-limit` on credential/reset endpoints.
- `express-mongo-sanitize` to strip Mongo operator injection attempts.
- Centralized error handler that hides stack traces in production.
- Password reset flow hashes reset tokens with SHA-256 at rest and responds identically whether or not an email is registered.

## Needed before any real clinical deployment
1. **Admin provisioning & MFA** — public `/register` blocks self-registration as `admin`. Provision admins via protected internal tooling and require multi-factor authentication for clinical staff.
2. **Encryption at rest & network allowlisting** — enable MongoDB Atlas encryption at rest and restrict network access to static egress IPs rather than `0.0.0.0/0`.
3. **Immutable audit logging** — log every read, creation, modification, export, and deletion of patient data (required for HIPAA, NDPR, GDPR).
4. **Ward / patient-list scoping** — scope nurses and student nurses to their assigned wards rather than all patients hospital-wide.
5. **Short-lived access tokens + refresh token rotation** — shorten JWT lifetimes from `7d` to `15m` paired with revocable refresh tokens, or store tokens strictly in same-site `httpOnly` cookies behind a reverse proxy on a single domain.
6. **Secrets management & rotation** — manage `JWT_SECRET` and `SMTP_*` credentials in your cloud provider's secret manager and rotate them periodically.
7. **Automated backups, retention & penetration testing** — configure point-in-time database backups, run `npm audit` in CI, and complete a clinical safety & security review prior to production use.
