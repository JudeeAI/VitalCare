const PDFDocument = require("pdfkit");

/**
 * All PDF builders write directly to the provided `res` stream and call
 * `.end()` when finished. Callers are responsible for setting response headers first.
 */

function sanitizeFilename(input, fallback = "report") {
  const cleaned = String(input ?? "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return cleaned || fallback;
}

function pdfHeader(doc, title, subtitle) {
  doc
    .fillColor("#0B1220")
    .fontSize(18)
    .font("Helvetica-Bold")
    .text("VitalCare", { continued: false });
  doc
    .fontSize(10)
    .font("Helvetica")
    .fillColor("#64748B")
    .text("Vital Signs Monitoring Report")
    .moveDown(0.5);
  doc
    .strokeColor("#E4E7EB")
    .lineWidth(1)
    .moveTo(doc.x, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .stroke()
    .moveDown(1);

  doc.fillColor("#0B1220").fontSize(14).font("Helvetica-Bold").text(title);
  if (subtitle) {
    doc.fontSize(10).font("Helvetica").fillColor("#64748B").text(subtitle);
  }
  doc.moveDown(1);
  doc.fillColor("#0B1220").font("Helvetica");
}

function pdfFooter(doc) {
  const generatedOn = new Date().toISOString();
  doc
    .fontSize(8)
    .fillColor("#94A3B8")
    .text(`Generated ${generatedOn} · VitalCare — for clinical use under qualified supervision`, {
      align: "center",
    });
}

function createPipedPDF(res) {
  const doc = new PDFDocument({ margin: 50 });
  doc.on("error", (err) => {
    console.error("PDF stream error:", err.message);
    if (!res.headersSent) {
      res.status(500).end();
    } else {
      res.destroy(err);
    }
  });
  doc.pipe(res);
  return doc;
}

function buildPatientReportPDF(res, patient, vitals, alerts, counts = {}) {
  const doc = createPipedPDF(res);
  const totalVitals = counts.totalVitals ?? vitals.length;
  const totalAlerts = counts.totalAlerts ?? alerts.length;

  pdfHeader(doc, `Patient Report — ${patient.fullName}`, `Hospital No. ${patient.hospitalNumber}`);

  doc.fontSize(11).font("Helvetica-Bold").text("Patient Information");
  doc.font("Helvetica").fontSize(10);
  doc.text(
    `Age: ${patient.age}   Gender: ${patient.gender}   Ward: ${patient.ward}   Bed: ${
      patient.bedNumber || "—"
    }`
  );
  doc.text(`Diagnosis: ${patient.diagnosis || "—"}`);
  doc.text(`Date admitted: ${new Date(patient.dateAdmitted).toLocaleDateString()}`);
  doc.text(`Status: ${patient.status}`);
  doc.moveDown(1);

  doc.fontSize(11).font("Helvetica-Bold").text("Latest Vitals");
  doc.font("Helvetica").fontSize(10);
  const latest = vitals[vitals.length - 1];
  if (latest) {
    doc.text(
      `BP ${latest.systolicBP}/${latest.diastolicBP} mmHg   Pulse ${latest.pulse} bpm   Temp ${latest.temperature}°C   RR ${latest.respiratoryRate}/min   SpO2 ${latest.oxygenSaturation}%`
    );
    doc.text(
      `EWS: ${latest.ewsScore} (${latest.ewsRisk} risk)   Recorded: ${new Date(
        latest.recordedAt
      ).toLocaleString()}`
    );
  } else {
    doc.text("No vitals recorded yet.");
  }
  doc.moveDown(1);

  doc.fontSize(11).font("Helvetica-Bold").text(`Vital Signs History (${totalVitals} total, latest 15)`);
  doc.moveDown(0.3);
  vitals.slice(-15).forEach((v) => {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#334155")
      .text(
        `${new Date(v.recordedAt).toLocaleString()}  |  BP ${v.systolicBP}/${v.diastolicBP}  HR ${v.pulse}  T ${v.temperature}°C  RR ${v.respiratoryRate}  SpO2 ${v.oxygenSaturation}%  EWS ${v.ewsScore}`
      );
  });
  doc.moveDown(1);

  doc
    .fontSize(11)
    .font("Helvetica-Bold")
    .fillColor("#0B1220")
    .text(`Alert History (${totalAlerts} total, latest 15)`);
  doc.moveDown(0.3);
  if (alerts.length === 0) {
    doc.font("Helvetica").fontSize(9).fillColor("#334155").text("No alerts recorded.");
  } else {
    alerts.slice(-15).forEach((a) => {
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(
          a.severity === "critical" ? "#DC2626" : a.severity === "warning" ? "#D97706" : "#334155"
        )
        .text(
          `${new Date(a.createdAt).toLocaleString()}  |  [${a.severity.toUpperCase()}] ${a.alertType} — ${a.message}`
        );
    });
  }

  doc.moveDown(2);
  pdfFooter(doc);
  doc.end();
}

function buildVitalsReportPDF(res, vitals, scopeLabel) {
  const doc = createPipedPDF(res);

  pdfHeader(doc, "Vital Signs Report", scopeLabel);

  vitals.forEach((v) => {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#334155")
      .text(
        `${new Date(v.recordedAt).toLocaleString()}  |  ${v.patientId?.fullName || "Unknown patient"}  BP ${v.systolicBP}/${v.diastolicBP}  HR ${v.pulse}  T ${v.temperature}°C  RR ${v.respiratoryRate}  SpO2 ${v.oxygenSaturation}%  EWS ${v.ewsScore} (${v.ewsRisk})`
      );
  });

  doc.moveDown(2);
  pdfFooter(doc);
  doc.end();
}

function buildAlertReportPDF(res, alerts, scopeLabel) {
  const doc = createPipedPDF(res);

  pdfHeader(doc, "Alert Report", scopeLabel);

  alerts.forEach((a) => {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(
        a.severity === "critical" ? "#DC2626" : a.severity === "warning" ? "#D97706" : "#334155"
      )
      .text(
        `${new Date(a.createdAt).toLocaleString()}  |  [${a.severity.toUpperCase()}] ${a.alertType} — ${a.patientId?.fullName || "Unknown patient"} — ${a.message} (${a.status})`
      );
  });

  doc.moveDown(2);
  pdfFooter(doc);
  doc.end();
}

/**
 * CSV escaping that handles commas/quotes/CR/LF AND neutralizes spreadsheet
 * formula-injection prefixes (=, +, -, @, tab, CR) on non-numeric strings.
 */
function csvEscape(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCSV(rows, columns) {
  const header = columns.map((c) => csvEscape(c.label)).join(",");
  const lines = rows.map((row) => columns.map((c) => csvEscape(c.value(row))).join(","));
  return [header, ...lines].join("\n");
}

function patientsToCSV(patients) {
  return toCSV(patients, [
    { label: "Full Name", value: (p) => p.fullName },
    { label: "Age", value: (p) => p.age },
    { label: "Gender", value: (p) => p.gender },
    { label: "Hospital Number", value: (p) => p.hospitalNumber },
    { label: "Ward", value: (p) => p.ward },
    { label: "Bed Number", value: (p) => p.bedNumber },
    { label: "Diagnosis", value: (p) => p.diagnosis },
    { label: "Phone Number", value: (p) => p.phoneNumber },
    { label: "Emergency Contact", value: (p) => p.emergencyContact },
    { label: "Date Admitted", value: (p) => new Date(p.dateAdmitted).toISOString() },
    { label: "Status", value: (p) => p.status },
  ]);
}

function vitalsToCSV(vitals) {
  return toCSV(vitals, [
    { label: "Patient", value: (v) => v.patientId?.fullName || v.patientId },
    { label: "Recorded At", value: (v) => new Date(v.recordedAt).toISOString() },
    { label: "Systolic BP", value: (v) => v.systolicBP },
    { label: "Diastolic BP", value: (v) => v.diastolicBP },
    { label: "Pulse", value: (v) => v.pulse },
    { label: "Temperature", value: (v) => v.temperature },
    { label: "Respiratory Rate", value: (v) => v.respiratoryRate },
    { label: "Oxygen Saturation", value: (v) => v.oxygenSaturation },
    { label: "EWS Score", value: (v) => v.ewsScore },
    { label: "EWS Risk", value: (v) => v.ewsRisk },
    { label: "Remarks", value: (v) => v.remarks },
    { label: "Recorded By", value: (v) => v.recordedBy?.name || v.recordedBy },
  ]);
}

module.exports = {
  sanitizeFilename,
  csvEscape,
  buildPatientReportPDF,
  buildVitalsReportPDF,
  buildAlertReportPDF,
  patientsToCSV,
  vitalsToCSV,
};
