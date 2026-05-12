import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/schema';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

function resolvePatientId(req: Request, res: Response): string | null {
  const { id } = req.params;
  const db = getDb();
  // providers/dispatchers can access any profile by profile ID
  if (req.user!.role !== 'patient') {
    const p = db.prepare('SELECT id FROM patient_profiles WHERE id = ?').get(id) as any;
    if (!p) { res.status(404).json({ error: 'Patient not found' }); return null; }
    return p.id;
  }
  // patients can only access their own profile
  const p = db.prepare('SELECT id FROM patient_profiles WHERE user_id = ? AND id = ?').get(req.user!.userId, id) as any;
  if (!p) { res.status(403).json({ error: 'Access denied' }); return null; }
  return p.id;
}

// GET /api/patients/:id  — full patient summary
router.get('/:id', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;

  const db = getDb();
  const profile = db.prepare(`
    SELECT pp.*, u.first_name, u.last_name, u.email, u.phone as user_phone
    FROM patient_profiles pp
    JOIN users u ON u.id = pp.user_id
    WHERE pp.id = ?
  `).get(profileId) as any;

  const conditions = db.prepare('SELECT * FROM medical_conditions WHERE patient_id = ?').all(profileId);
  const medications = db.prepare('SELECT * FROM medications WHERE patient_id = ? AND is_active = 1').all(profileId);
  const allergies = db.prepare('SELECT * FROM allergies WHERE patient_id = ?').all(profileId);
  const polst = db.prepare('SELECT * FROM polst_directives WHERE patient_id = ? ORDER BY created_at DESC LIMIT 1').get(profileId);
  const contacts = db.prepare('SELECT * FROM emergency_contacts WHERE patient_id = ?').all(profileId);
  const devices = db.prepare('SELECT * FROM registered_devices WHERE patient_id = ? AND is_active = 1').all(profileId);

  res.json({ profile, conditions, medications, allergies, polst, contacts, devices });
});

// PUT /api/patients/:id/profile
router.put('/:id/profile', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;

  const { dateOfBirth, gender, bloodType, heightCm, weightKg, address, city, state, zip, insuranceProvider, insuranceId } = req.body;
  const db = getDb();
  db.prepare(`UPDATE patient_profiles SET
    date_of_birth=?, gender=?, blood_type=?, height_cm=?, weight_kg=?,
    address=?, city=?, state=?, zip=?, insurance_provider=?, insurance_id=?,
    updated_at=datetime('now') WHERE id=?`).run(
    dateOfBirth, gender, bloodType, heightCm, weightKg,
    address, city, state, zip, insuranceProvider, insuranceId, profileId
  );
  res.json({ success: true });
});

// POST /api/patients/:id/conditions
router.post('/:id/conditions', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  const { condition, icd10Code, diagnosedDate, status, notes } = req.body;
  const db = getDb();
  const id = uuidv4();
  db.prepare('INSERT INTO medical_conditions (id,patient_id,condition,icd10_code,diagnosed_date,status,notes) VALUES (?,?,?,?,?,?,?)').run(
    id, profileId, condition, icd10Code ?? null, diagnosedDate ?? null, status ?? 'active', notes ?? null
  );
  res.status(201).json({ id });
});

router.delete('/:id/conditions/:condId', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  getDb().prepare('DELETE FROM medical_conditions WHERE id=? AND patient_id=?').run(req.params.condId, profileId);
  res.json({ success: true });
});

// POST /api/patients/:id/medications
router.post('/:id/medications', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  const { name, dose, frequency, route, prescriber, startDate, notes } = req.body;
  const id = uuidv4();
  getDb().prepare('INSERT INTO medications (id,patient_id,name,dose,frequency,route,prescriber,start_date,notes,is_active) VALUES (?,?,?,?,?,?,?,?,?,1)').run(
    id, profileId, name, dose, frequency, route ?? 'oral', prescriber ?? null, startDate ?? null, notes ?? null
  );
  res.status(201).json({ id });
});

router.delete('/:id/medications/:medId', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  getDb().prepare('UPDATE medications SET is_active=0 WHERE id=? AND patient_id=?').run(req.params.medId, profileId);
  res.json({ success: true });
});

// POST /api/patients/:id/allergies
router.post('/:id/allergies', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  const { allergen, type, reaction, severity, notes } = req.body;
  const id = uuidv4();
  getDb().prepare('INSERT INTO allergies (id,patient_id,allergen,type,reaction,severity,notes) VALUES (?,?,?,?,?,?,?)').run(
    id, profileId, allergen, type, reaction, severity, notes ?? null
  );
  res.status(201).json({ id });
});

router.delete('/:id/allergies/:allergId', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  getDb().prepare('DELETE FROM allergies WHERE id=? AND patient_id=?').run(req.params.allergId, profileId);
  res.json({ success: true });
});

// PUT /api/patients/:id/polst
router.put('/:id/polst', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  const {
    cprPreference, ventilatorPreference, hospitalizationPreference,
    feedingTubePreference, antibioticsPreference, organDonation,
    healthcareProxyName, healthcareProxyPhone, healthcareProxyRelationship,
    physicianName, physicianNpi, signedDate, notes
  } = req.body;

  const db = getDb();
  const existing = db.prepare('SELECT id FROM polst_directives WHERE patient_id=?').get(profileId) as any;
  if (existing) {
    db.prepare(`UPDATE polst_directives SET
      cpr_preference=?, ventilator_preference=?, hospitalization_preference=?,
      feeding_tube_preference=?, antibiotics_preference=?, organ_donation=?,
      healthcare_proxy_name=?, healthcare_proxy_phone=?, healthcare_proxy_relationship=?,
      physician_name=?, physician_npi=?, signed_date=?, notes=?,
      updated_at=datetime('now') WHERE patient_id=?`).run(
      cprPreference, ventilatorPreference, hospitalizationPreference,
      feedingTubePreference, antibioticsPreference, organDonation ? 1 : 0,
      healthcareProxyName, healthcareProxyPhone, healthcareProxyRelationship,
      physicianName, physicianNpi, signedDate, notes, profileId
    );
  } else {
    db.prepare(`INSERT INTO polst_directives (id,patient_id,cpr_preference,ventilator_preference,hospitalization_preference,feeding_tube_preference,antibiotics_preference,organ_donation,healthcare_proxy_name,healthcare_proxy_phone,healthcare_proxy_relationship,physician_name,physician_npi,signed_date,notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      uuidv4(), profileId,
      cprPreference, ventilatorPreference, hospitalizationPreference,
      feedingTubePreference, antibioticsPreference, organDonation ? 1 : 0,
      healthcareProxyName, healthcareProxyPhone, healthcareProxyRelationship,
      physicianName, physicianNpi, signedDate, notes
    );
  }
  res.json({ success: true });
});

// POST /api/patients/:id/devices
router.post('/:id/devices', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  const { deviceType, deviceIdentifier, deviceName } = req.body;
  const id = uuidv4();
  try {
    getDb().prepare('INSERT INTO registered_devices (id,patient_id,device_type,device_identifier,device_name) VALUES (?,?,?,?,?)').run(
      id, profileId, deviceType, deviceIdentifier, deviceName ?? null
    );
    res.status(201).json({ id });
  } catch {
    res.status(409).json({ error: 'Device already registered' });
  }
});

router.delete('/:id/devices/:devId', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  getDb().prepare('UPDATE registered_devices SET is_active=0 WHERE id=? AND patient_id=?').run(req.params.devId, profileId);
  res.json({ success: true });
});

// POST /api/patients/:id/contacts
router.post('/:id/contacts', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  const { name, relationship, phone, isPrimary } = req.body;
  const db = getDb();
  if (isPrimary) {
    db.prepare('UPDATE emergency_contacts SET is_primary=0 WHERE patient_id=?').run(profileId);
  }
  const id = uuidv4();
  db.prepare('INSERT INTO emergency_contacts (id,patient_id,name,relationship,phone,is_primary) VALUES (?,?,?,?,?,?)').run(
    id, profileId, name, relationship, phone, isPrimary ? 1 : 0
  );
  res.status(201).json({ id });
});

router.delete('/:id/contacts/:contactId', (req: Request, res: Response) => {
  const profileId = resolvePatientId(req, res);
  if (!profileId) return;
  getDb().prepare('DELETE FROM emergency_contacts WHERE id=? AND patient_id=?').run(req.params.contactId, profileId);
  res.json({ success: true });
});

// GET /api/patients (provider/dispatcher only) — search patients
router.get('/', requireRole('provider', 'dispatcher', 'admin'), (req: Request, res: Response) => {
  const { q } = req.query;
  const db = getDb();
  let rows;
  if (q) {
    const term = `%${q}%`;
    rows = db.prepare(`SELECT pp.id, u.first_name, u.last_name, u.email, pp.date_of_birth, pp.blood_type
      FROM patient_profiles pp JOIN users u ON u.id=pp.user_id
      WHERE u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?`).all(term, term, term);
  } else {
    rows = db.prepare(`SELECT pp.id, u.first_name, u.last_name, u.email, pp.date_of_birth, pp.blood_type
      FROM patient_profiles pp JOIN users u ON u.id=pp.user_id LIMIT 50`).all();
  }
  res.json(rows);
});

export default router;
