const nodemailer = require("nodemailer");

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST) return null;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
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

module.exports = { sendCriticalAlertEmail };
