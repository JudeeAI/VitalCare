const nodemailer = require("nodemailer");

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === "true"
      : port === 465;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        }
      : undefined,
  });
  return transporter;
}

/**
 * Sends a critical-alert email to the configured admin address.
 * Silently no-ops if SMTP isn't configured (e.g. local development),
 * so the alert pipeline never fails because email isn't set up.
 */
async function sendCriticalAlertEmail({ patientName, alertType, message }) {
  const t = getTransporter();
  if (!t || !process.env.ALERT_EMAIL_TO) return;

  try {
    await t.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.ALERT_EMAIL_TO,
      subject: `VitalCare Critical Alert — ${alertType} (${patientName})`,
      text: `A critical alert was raised for ${patientName}.\n\n${alertType}: ${message}\n\nLog in to VitalCare to review and respond.`,
    });
  } catch (err) {
    // Email failures should never break the alert pipeline.
    console.error("Failed to send alert email:", err.message);
  }
}

/**
 * Sends a password-reset link to a registered user when SMTP is configured.
 * Silently logs & resolves if SMTP isn't configured.
 */
async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const t = getTransporter();
  if (!t || !to) return false;

  try {
    await t.sendMail({
      from: process.env.SMTP_USER,
      to,
      subject: "VitalCare — Password Reset Request",
      text: `Hello ${name || "clinician"},\n\nA password reset was requested for your VitalCare account.\n\nReset your password within 30 minutes using the link below:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    });
    return true;
  } catch (err) {
    console.error("Failed to send password reset email:", err.message);
    return false;
  }
}

module.exports = { sendCriticalAlertEmail, sendPasswordResetEmail };
