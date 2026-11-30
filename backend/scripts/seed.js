require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const validateEnv = require("../config/env");

const User = require("../models/User");
const Patient = require("../models/Patient");
const Vital = require("../models/Vital");
const Alert = require("../models/Alert");
const Medication = require("../models/Medication");
const DoseLog = require("../models/DoseLog");
const { calculateEWS } = require("../services/ewsService");
const { evaluateVitals } = require("../services/alertEngine");
const { ensurePendingDoses } = require("../services/missedDoseService");

async function seed() {
  validateEnv();
  await connectDB();

  const shouldReset = process.argv.includes("--reset");
  if (shouldReset) {
    await Promise.all([
      DoseLog.deleteMany({}),
      Medication.deleteMany({}),
      Alert.deleteMany({}),
      Vital.deleteMany({}),
      Patient.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log("Cleared existing VitalCare collections.");
  }

  const demoUsers = [
    {
      name: "Adaeze Okafor (Admin)",
      email: "admin@vitalcare.local",
      password: "Password123!",
      role: "admin",
    },
    {
      name: "Chinedu Nwosu (RN)",
      email: "nurse@vitalcare.local",
      password: "Password123!",
      role: "nurse",
    },
    {
      name: "Amina Bello (Student RN)",
      email: "student@vitalcare.local",
      password: "Password123!",
      role: "student_nurse",
    },
  ];

  const createdUsers = {};
  for (const u of demoUsers) {
    let user = await User.findOne({ email: u.email });
    if (!user) {
      user = await User.create(u);
      console.log(`Created ${u.role} user: ${u.email}`);
    } else {
      console.log(`Existing ${u.role} user found: ${u.email}`);
    }
    createdUsers[u.role] = user;
  }

  const nurse = createdUsers.nurse;

  const samplePatients = [
    {
      fullName: "Ngozi Eze",
      age: 58,
      gender: "female",
      hospitalNumber: "VC-1001",
      ward: "Medical Ward A",
      bedNumber: "A-04",
      diagnosis: "Community-acquired pneumonia",
      phoneNumber: "+234-803-555-0101",
      emergencyContact: "Emeka Eze (+234-803-555-0102)",
      status: "active",
      vitals: [
        {
          systolicBP: 126,
          diastolicBP: 78,
          pulse: 84,
          temperature: 37.4,
          respiratoryRate: 18,
          oxygenSaturation: 96,
          remarks: "Stable on room air",
          hoursAgo: 8,
        },
        {
          systolicBP: 138,
          diastolicBP: 86,
          pulse: 108,
          temperature: 38.7,
          respiratoryRate: 24,
          oxygenSaturation: 92,
          remarks: "Febrile episode; started humidified O2",
          hoursAgo: 2,
        },
      ],
      medications: [
        {
          drugName: "Amoxicillin-Clavulanate",
          dose: "1.2 g",
          frequency: "TID",
          route: "IV",
          prescribedBy: "Dr. Okonkwo",
          instructions: "Infuse slowly over 5 minutes",
        },
        {
          drugName: "Paracetamol",
          dose: "1 g",
          frequency: "PRN",
          route: "oral",
          prescribedBy: "Dr. Okonkwo",
          instructions: "For fever > 38.0°C (max 4g/24h)",
        },
      ],
    },
    {
      fullName: "Tunde Adeyemi",
      age: 67,
      gender: "male",
      hospitalNumber: "VC-1002",
      ward: "HDU",
      bedNumber: "H-02",
      diagnosis: "Hypertensive urgency",
      phoneNumber: "+234-802-555-0199",
      emergencyContact: "Folake Adeyemi (+234-802-555-0200)",
      status: "active",
      vitals: [
        {
          systolicBP: 184,
          diastolicBP: 112,
          pulse: 94,
          temperature: 36.8,
          respiratoryRate: 19,
          oxygenSaturation: 97,
          remarks: "Admitted with occipital headache",
          hoursAgo: 4,
        },
      ],
      medications: [
        {
          drugName: "Amlodipine",
          dose: "10 mg",
          frequency: "OD",
          route: "oral",
          prescribedBy: "Dr. Ibrahim",
          instructions: "Morning dose",
        },
      ],
    },
  ];

  for (const sample of samplePatients) {
    const existingPatient = await Patient.findOne({ hospitalNumber: sample.hospitalNumber });
    if (existingPatient) {
      console.log(`Skipping existing patient ${sample.hospitalNumber}`);
      continue;
    }

    const { vitals, medications, ...patientData } = sample;
    const patient = await Patient.create({ ...patientData, createdBy: nurse._id });

    for (const v of vitals) {
      const { hoursAgo, ...reading } = v;
      const ews = calculateEWS(reading);
      const recordedAt = new Date(Date.now() - hoursAgo * 3600 * 1000);
      const vitalDoc = await Vital.create({
        ...reading,
        patientId: patient._id,
        recordedBy: nurse._id,
        recordedAt,
        ewsScore: ews.score,
        ewsRisk: ews.risk,
      });

      const alerts = evaluateVitals(reading);
      let hasCritical = false;
      for (const a of alerts) {
        if (a.severity === "critical") hasCritical = true;
        await Alert.create({
          patientId: patient._id,
          vitalId: vitalDoc._id,
          alertType: a.alertType,
          severity: a.severity,
          message: a.message,
          createdAt: recordedAt,
        });
      }
      if (hasCritical) {
        patient.status = "critical";
        await patient.save();
      }
    }

    for (const m of medications) {
      const med = await Medication.create({
        ...m,
        patientId: patient._id,
        createdBy: nurse._id,
      });
      await ensurePendingDoses(med);
    }

    console.log(`Seeded patient ${patient.fullName} (${patient.hospitalNumber})`);
  }

  console.log("\nSeed complete. Demo credentials (password: Password123!):");
  console.log("  Admin:         admin@vitalcare.local");
  console.log("  Nurse:         nurse@vitalcare.local");
  console.log("  Student Nurse: student@vitalcare.local");

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect();
  process.exit(1);
});
