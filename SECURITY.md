# VitalCare — Security Best Practices

This is a student/portfolio-grade implementation. Before handling **real patient
data**, the items below should be addressed — they go beyond what's wired up
in this build.

## Already in place
- Passwords hashed with bcrypt (never stored or logged in plaintext).
- JWT auth with expiry; tokens carried via Bearer header and a backup `httpOnly` cookie.
- RBAC middleware (`admin` / `nurse` / `student_nurse`) on every write route.
- `helmet()` for sensible HTTP security headers.
- `express-rate-limit` on auth routes to slow brute-force attempts.
- `express-mongo-sanitize` to strip Mongo operator injection attempts from input.
- Centralized error handler that hides stack traces in production.
- Password reset flow doesn't reveal whether an email is registered.

## Needed before any real clinical deployment
1. **Admin provisioning** — the public `/register` endpoint deliberately blocks
   self-registration as `admin`. In production, admin accounts should be
   created by an existing admin through a separate protected endpoint, or
   seeded directly in the database — never exposed publicly.
2. **Encryption at rest** — enable MongoDB Atlas's encryption-at-rest (on by
   default on Atlas) and restrict network access to known IPs rather than `0.0.0.0/0`.
3. **Audit logging** — log who viewed/edited/deleted which patient record and
   when. This is a hard requirement for most healthcare compliance regimes
   (e.g. HIPAA in the US, NDPR in Nigeria) and isn't implemented here.
4. **Field-level access control** — right now any authenticated role can read
   any patient. Consider scoping nurses/student nurses to their assigned
   ward or patient list.
5. **Transport security** — always run behind HTTPS in production (Vercel/Render
   do this by default) and consider HSTS.
6. **Secrets management** — never commit `.env`; rotate `JWT_SECRET` and SMTP
   credentials periodically; use your host's secret manager rather than plain
   environment variables where available.
7. **Input validation coverage** — `express-validator` is wired up for auth
   routes only in this build; extend validation chains to the patient and
   vitals routes before production use.
8. **Backups & retention** — configure automated Atlas backups and a data
   retention/deletion policy.
9. **Penetration testing / dependency scanning** — run `npm audit` regularly
   and consider a third-party security review before going live with real
   patient data.

This list isn't exhaustive — treat it as a starting checklist, not a
certification that the system is compliant or production-ready.
