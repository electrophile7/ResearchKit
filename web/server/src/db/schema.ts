import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(__dirname, '../../data/platform.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    const fs = require('fs');
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('patient','provider','dispatcher','admin')),
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_login TEXT
    );

    CREATE TABLE IF NOT EXISTS patient_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      date_of_birth TEXT,
      gender TEXT,
      blood_type TEXT,
      height_cm REAL,
      weight_kg REAL,
      photo_url TEXT,
      address TEXT,
      city TEXT,
      state TEXT,
      zip TEXT,
      insurance_provider TEXT,
      insurance_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS emergency_contacts (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL REFERENCES patient_profiles(id),
      name TEXT NOT NULL,
      relationship TEXT NOT NULL,
      phone TEXT NOT NULL,
      is_primary INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS medical_conditions (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL REFERENCES patient_profiles(id),
      condition TEXT NOT NULL,
      icd10_code TEXT,
      diagnosed_date TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','resolved','chronic')),
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS medications (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL REFERENCES patient_profiles(id),
      name TEXT NOT NULL,
      dose TEXT NOT NULL,
      frequency TEXT NOT NULL,
      route TEXT NOT NULL DEFAULT 'oral',
      prescriber TEXT,
      start_date TEXT,
      end_date TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS allergies (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL REFERENCES patient_profiles(id),
      allergen TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('drug','food','environmental','other')),
      reaction TEXT NOT NULL,
      severity TEXT NOT NULL CHECK(severity IN ('mild','moderate','severe','life-threatening')),
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS polst_directives (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL REFERENCES patient_profiles(id),
      cpr_preference TEXT NOT NULL CHECK(cpr_preference IN ('attempt','do_not_attempt')),
      ventilator_preference TEXT NOT NULL CHECK(ventilator_preference IN ('full_support','time_limited','comfort_only')),
      hospitalization_preference TEXT NOT NULL CHECK(hospitalization_preference IN ('full_treatment','selective','comfort_only')),
      feeding_tube_preference TEXT NOT NULL CHECK(feeding_tube_preference IN ('long_term','time_limited','no_feeding_tube')),
      antibiotics_preference TEXT NOT NULL CHECK(antibiotics_preference IN ('full_treatment','time_limited','comfort_only')),
      organ_donation INTEGER NOT NULL DEFAULT 0,
      healthcare_proxy_name TEXT,
      healthcare_proxy_phone TEXT,
      healthcare_proxy_relationship TEXT,
      physician_name TEXT,
      physician_npi TEXT,
      signed_date TEXT,
      document_url TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS registered_devices (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL REFERENCES patient_profiles(id),
      device_type TEXT NOT NULL CHECK(device_type IN ('iphone','life_alert','apple_watch','fitbit','garmin','other')),
      device_identifier TEXT NOT NULL UNIQUE,
      device_name TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      registered_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_ping TEXT
    );

    CREATE TABLE IF NOT EXISTS emergency_alerts (
      id TEXT PRIMARY KEY,
      patient_id TEXT REFERENCES patient_profiles(id),
      device_id TEXT REFERENCES registered_devices(id),
      device_identifier TEXT,
      alert_type TEXT NOT NULL CHECK(alert_type IN ('fall','manual','auto_sos','cardiac','inactivity')),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','dispatched','resolved','false_alarm')),
      latitude REAL,
      longitude REAL,
      address TEXT,
      vitals_snapshot TEXT,
      dispatched_to TEXT,
      dispatch_notes TEXT,
      pcr_generated INTEGER NOT NULL DEFAULT 0,
      pcr_data TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS triage_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id),
      session_token TEXT NOT NULL,
      chief_complaint TEXT,
      symptoms TEXT,
      severity_score INTEGER,
      recommendation TEXT CHECK(recommendation IN ('911','er_transport','urgent_care','clinic','telemedicine')),
      recommendation_reason TEXT,
      disposition TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS telemedicine_sessions (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL REFERENCES patient_profiles(id),
      provider_id TEXT NOT NULL REFERENCES users(id),
      room_id TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','waiting','active','completed','cancelled')),
      chief_complaint TEXT,
      notes TEXT,
      scheduled_at TEXT,
      started_at TEXT,
      ended_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pcr_records (
      id TEXT PRIMARY KEY,
      alert_id TEXT REFERENCES emergency_alerts(id),
      patient_id TEXT REFERENCES patient_profiles(id),
      unit_id TEXT,
      crew_lead TEXT,
      dispatch_time TEXT,
      arrival_time TEXT,
      transport_time TEXT,
      destination TEXT,
      chief_complaint TEXT,
      mechanism TEXT,
      vitals_series TEXT,
      treatments TEXT,
      medications_given TEXT,
      narrative TEXT,
      patient_snapshot TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Seed demo accounts if empty
  const count = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  if (count === 0) {
    seedDemoData(db);
  }
}

function seedDemoData(db: Database.Database) {
  const patientId = uuidv4();
  const providerId = uuidv4();
  const dispatcherId = uuidv4();
  const profileId = uuidv4();
  const deviceId = uuidv4();

  const pw = bcrypt.hashSync('demo1234', 10);

  db.prepare(`INSERT INTO users (id,email,password_hash,role,first_name,last_name,phone) VALUES (?,?,?,?,?,?,?)`).run(
    patientId, 'patient@demo.com', pw, 'patient', 'Jane', 'Doe', '555-100-0001'
  );
  db.prepare(`INSERT INTO users (id,email,password_hash,role,first_name,last_name,phone) VALUES (?,?,?,?,?,?,?)`).run(
    providerId, 'provider@demo.com', pw, 'provider', 'Dr. Marcus', 'Reyes', '555-200-0002'
  );
  db.prepare(`INSERT INTO users (id,email,password_hash,role,first_name,last_name,phone) VALUES (?,?,?,?,?,?,?)`).run(
    dispatcherId, 'dispatch@demo.com', pw, 'dispatcher', 'Sam', 'Taylor', '555-911-0003'
  );

  db.prepare(`INSERT INTO patient_profiles (id,user_id,date_of_birth,gender,blood_type,height_cm,weight_kg,address,city,state,zip,insurance_provider,insurance_id)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    profileId, patientId, '1952-06-14', 'female', 'O+', 160, 68,
    '123 Maple St', 'Springfield', 'IL', '62701', 'Medicare', 'MCR-8872341'
  );

  db.prepare(`INSERT INTO emergency_contacts (id,patient_id,name,relationship,phone,is_primary) VALUES (?,?,?,?,?,?)`).run(
    uuidv4(), profileId, 'Robert Doe', 'Spouse', '555-100-9999', 1
  );

  const conditions = [
    ['Hypertension', 'I10', 'chronic'],
    ['Type 2 Diabetes Mellitus', 'E11', 'chronic'],
    ['Atrial Fibrillation', 'I48.91', 'active'],
    ['Osteoporosis', 'M81.0', 'chronic'],
  ];
  for (const [c, icd, s] of conditions) {
    db.prepare(`INSERT INTO medical_conditions (id,patient_id,condition,icd10_code,status) VALUES (?,?,?,?,?)`).run(
      uuidv4(), profileId, c, icd, s
    );
  }

  const meds = [
    ['Metoprolol Succinate', '50mg', 'once daily', 'oral', 'Dr. Reyes'],
    ['Metformin', '1000mg', 'twice daily', 'oral', 'Dr. Reyes'],
    ['Apixaban (Eliquis)', '5mg', 'twice daily', 'oral', 'Dr. Reyes'],
    ['Atorvastatin', '40mg', 'once daily at bedtime', 'oral', 'Dr. Reyes'],
    ['Alendronate', '70mg', 'once weekly', 'oral', 'Dr. Reyes'],
    ['Lisinopril', '10mg', 'once daily', 'oral', 'Dr. Reyes'],
  ];
  for (const [name, dose, freq, route, prescriber] of meds) {
    db.prepare(`INSERT INTO medications (id,patient_id,name,dose,frequency,route,prescriber,is_active) VALUES (?,?,?,?,?,?,?,1)`).run(
      uuidv4(), profileId, name, dose, freq, route, prescriber
    );
  }

  const allergies = [
    ['Penicillin', 'drug', 'Anaphylaxis, hives', 'life-threatening'],
    ['Sulfa drugs', 'drug', 'Rash, difficulty breathing', 'severe'],
    ['Shellfish', 'food', 'Hives, throat swelling', 'severe'],
    ['Latex', 'environmental', 'Contact dermatitis', 'moderate'],
  ];
  for (const [allergen, type, reaction, severity] of allergies) {
    db.prepare(`INSERT INTO allergies (id,patient_id,allergen,type,reaction,severity) VALUES (?,?,?,?,?,?)`).run(
      uuidv4(), profileId, allergen, type, reaction, severity
    );
  }

  db.prepare(`INSERT INTO polst_directives (id,patient_id,cpr_preference,ventilator_preference,hospitalization_preference,feeding_tube_preference,antibiotics_preference,organ_donation,healthcare_proxy_name,healthcare_proxy_phone,healthcare_proxy_relationship,physician_name,physician_npi,signed_date)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    uuidv4(), profileId,
    'do_not_attempt', 'comfort_only', 'selective', 'no_feeding_tube', 'comfort_only',
    0, 'Robert Doe', '555-100-9999', 'Spouse', 'Dr. Marcus Reyes', '1234567890', '2024-01-15'
  );

  db.prepare(`INSERT INTO registered_devices (id,patient_id,device_type,device_identifier,device_name,is_active) VALUES (?,?,?,?,?,1)`).run(
    deviceId, profileId, 'life_alert', 'LA-DEMO-001', 'Life Alert Pendant'
  );
  db.prepare(`INSERT INTO registered_devices (id,patient_id,device_type,device_identifier,device_name,is_active) VALUES (?,?,?,?,?,1)`).run(
    uuidv4(), profileId, 'apple_watch', 'AW-DEMO-9F3A', 'Apple Watch Series 9'
  );
}
