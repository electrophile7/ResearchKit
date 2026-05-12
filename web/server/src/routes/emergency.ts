import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/schema';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Build the full patient packet used by dispatch + EMS
export function buildPatientPacket(patientId: string) {
  const db = getDb();
  const profile = db.prepare(`
    SELECT pp.*, u.first_name, u.last_name, u.email, u.phone as user_phone
    FROM patient_profiles pp JOIN users u ON u.id=pp.user_id
    WHERE pp.id=?`).get(patientId) as any;

  if (!profile) return null;

  const conditions = db.prepare("SELECT * FROM medical_conditions WHERE patient_id=? AND status != 'resolved'").all(patientId);
  const medications = db.prepare('SELECT * FROM medications WHERE patient_id=? AND is_active=1').all(patientId);
  const allergies = db.prepare('SELECT * FROM allergies WHERE patient_id=?').all(patientId);
  const polst = db.prepare('SELECT * FROM polst_directives WHERE patient_id=? ORDER BY created_at DESC LIMIT 1').get(patientId) as any;
  const contacts = db.prepare('SELECT * FROM emergency_contacts WHERE patient_id=? ORDER BY is_primary DESC').all(patientId);

  return {
    patient: {
      id: profile.id,
      name: `${profile.first_name} ${profile.last_name}`,
      dob: profile.date_of_birth,
      gender: profile.gender,
      bloodType: profile.blood_type,
      heightCm: profile.height_cm,
      weightKg: profile.weight_kg,
      address: `${profile.address}, ${profile.city}, ${profile.state} ${profile.zip}`,
      insurance: { provider: profile.insurance_provider, id: profile.insurance_id },
      phone: profile.user_phone,
      email: profile.email,
    },
    conditions,
    medications,
    allergies,
    polst: polst ? {
      cprPreference: polst.cpr_preference,
      ventilatorPreference: polst.ventilator_preference,
      hospitalizationPreference: polst.hospitalization_preference,
      feedingTubePreference: polst.feeding_tube_preference,
      antibioticsPreference: polst.antibiotics_preference,
      organDonation: Boolean(polst.organ_donation),
      healthcareProxy: {
        name: polst.healthcare_proxy_name,
        phone: polst.healthcare_proxy_phone,
        relationship: polst.healthcare_proxy_relationship,
      },
      signedDate: polst.signed_date,
      notes: polst.notes,
    } : null,
    emergencyContacts: contacts,
  };
}

// Generate a PCR template pre-populated with patient data
function generatePCR(alertId: string, packet: any) {
  return {
    alertId,
    generatedAt: new Date().toISOString(),
    patient: packet.patient,
    chiefComplaint: '',
    mechanism: '',
    allergies: packet.allergies.map((a: any) => ({
      allergen: a.allergen,
      reaction: a.reaction,
      severity: a.severity,
    })),
    currentMedications: packet.medications.map((m: any) => ({
      name: m.name,
      dose: m.dose,
      frequency: m.frequency,
      route: m.route,
    })),
    medicalHistory: packet.conditions.map((c: any) => c.condition),
    polstSummary: packet.polst ? {
      dnr: packet.polst.cprPreference === 'do_not_attempt',
      comfortMeasuresOnly: packet.polst.hospitalizationPreference === 'comfort_only',
      proxy: packet.polst.healthcareProxy,
    } : null,
    vitals: [
      { time: new Date().toISOString(), bp: '', hr: '', spo2: '', rr: '', gcs: '', temp: '', glucose: '' }
    ],
    treatments: [],
    medicationsGiven: [],
    narrative: `Dispatched to ${packet.patient.address} for reported emergency. Patient is ${packet.patient.name}, DOB ${packet.patient.dob}, blood type ${packet.patient.bloodType}.`,
    transportDestination: '',
    crewLead: '',
    unitId: '',
  };
}

// Webhook: wearable/device triggers alert (can be called without auth — device uses device_identifier)
router.post('/device-alert', (req: Request, res: Response) => {
  const { deviceIdentifier, alertType, latitude, longitude, vitals } = req.body;
  if (!deviceIdentifier) {
    res.status(400).json({ error: 'Device identifier required' });
    return;
  }

  const db = getDb();
  const device = db.prepare('SELECT * FROM registered_devices WHERE device_identifier=? AND is_active=1').get(deviceIdentifier) as any;
  if (!device) {
    res.status(404).json({ error: 'Device not registered' });
    return;
  }

  // Update last ping
  db.prepare('UPDATE registered_devices SET last_ping=? WHERE id=?').run(new Date().toISOString(), device.id);

  const alertId = uuidv4();
  db.prepare(`INSERT INTO emergency_alerts (id,patient_id,device_id,device_identifier,alert_type,status,latitude,longitude,vitals_snapshot,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,datetime('now'),datetime('now'))`).run(
    alertId, device.patient_id, device.id, deviceIdentifier,
    alertType || 'manual', 'active',
    latitude ?? null, longitude ?? null,
    vitals ? JSON.stringify(vitals) : null
  );

  const packet = buildPatientPacket(device.patient_id);
  const pcr = packet ? generatePCR(alertId, packet) : null;

  if (pcr) {
    db.prepare('UPDATE emergency_alerts SET pcr_generated=1, pcr_data=? WHERE id=?').run(
      JSON.stringify(pcr), alertId
    );
  }

  // Emit via socket (injected from main server)
  const io = (req as any).io;
  if (io) {
    io.to('dispatch').emit('emergency:alert', {
      alertId,
      alertType: alertType || 'manual',
      deviceType: device.device_type,
      deviceName: device.device_name,
      patient: packet?.patient,
      location: { latitude, longitude },
      vitals,
      packet,
      pcr,
      timestamp: new Date().toISOString(),
    });
  }

  res.status(201).json({ alertId, packet, pcr });
});

// GET /api/emergency/alerts — active alerts for dispatch/provider
router.get('/alerts', requireAuth, (req: Request, res: Response) => {
  const db = getDb();
  const alerts = db.prepare(`
    SELECT ea.*, pp.id as profile_id, u.first_name, u.last_name, rd.device_type, rd.device_name
    FROM emergency_alerts ea
    LEFT JOIN patient_profiles pp ON pp.id = ea.patient_id
    LEFT JOIN users u ON u.id = pp.user_id
    LEFT JOIN registered_devices rd ON rd.id = ea.device_id
    ORDER BY ea.created_at DESC LIMIT 100
  `).all();
  res.json(alerts);
});

// GET /api/emergency/alerts/:id — full alert with patient packet
router.get('/alerts/:id', requireAuth, (req: Request, res: Response) => {
  const db = getDb();
  const alert = db.prepare('SELECT * FROM emergency_alerts WHERE id=?').get(req.params.id) as any;
  if (!alert) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }
  const packet = alert.patient_id ? buildPatientPacket(alert.patient_id) : null;
  const pcr = alert.pcr_data ? JSON.parse(alert.pcr_data) : null;
  res.json({ alert, packet, pcr });
});

// PATCH /api/emergency/alerts/:id — update status, dispatch notes
router.patch('/alerts/:id', requireAuth, (req: Request, res: Response) => {
  const { status, dispatchNotes, dispatchedTo } = req.body;
  const db = getDb();
  const alert = db.prepare('SELECT id FROM emergency_alerts WHERE id=?').get(req.params.id) as any;
  if (!alert) {
    res.status(404).json({ error: 'Alert not found' });
    return;
  }

  const resolvedAt = status === 'resolved' || status === 'false_alarm' ? "datetime('now')" : null;
  db.prepare(`UPDATE emergency_alerts SET
    status=COALESCE(?,status), dispatch_notes=COALESCE(?,dispatch_notes),
    dispatched_to=COALESCE(?,dispatched_to), updated_at=datetime('now')
    ${resolvedAt ? ", resolved_at=datetime('now')" : ''}
    WHERE id=?`).run(status ?? null, dispatchNotes ?? null, dispatchedTo ?? null, req.params.id);

  const io = (req as any).io;
  if (io) {
    io.to('dispatch').emit('emergency:updated', { alertId: req.params.id, status, dispatchNotes, dispatchedTo });
  }

  res.json({ success: true });
});

// GET /api/emergency/alerts/:id/pcr — get PCR for an alert
router.get('/alerts/:id/pcr', requireAuth, (req: Request, res: Response) => {
  const db = getDb();
  const alert = db.prepare('SELECT pcr_data FROM emergency_alerts WHERE id=?').get(req.params.id) as any;
  if (!alert) { res.status(404).json({ error: 'Alert not found' }); return; }
  if (!alert.pcr_data) { res.status(404).json({ error: 'PCR not generated for this alert' }); return; }
  res.json(JSON.parse(alert.pcr_data));
});

// PUT /api/emergency/alerts/:id/pcr — save updated PCR
router.put('/alerts/:id/pcr', requireAuth, (req: Request, res: Response) => {
  const db = getDb();
  db.prepare('UPDATE emergency_alerts SET pcr_data=?, pcr_generated=1, updated_at=? WHERE id=?').run(
    JSON.stringify(req.body), new Date().toISOString(), req.params.id
  );
  res.json({ success: true });
});

// Simulate alert (for demo/testing)
router.post('/simulate', requireAuth, (req: Request, res: Response) => {
  const db = getDb();
  const device = db.prepare('SELECT * FROM registered_devices WHERE device_identifier=? AND is_active=1').get('LA-DEMO-001') as any;
  if (!device) {
    res.status(404).json({ error: 'Demo device not found' });
    return;
  }

  const alertId = uuidv4();
  db.prepare(`INSERT INTO emergency_alerts (id,patient_id,device_id,device_identifier,alert_type,status,latitude,longitude,vitals_snapshot,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,datetime('now'),datetime('now'))`).run(
    alertId, device.patient_id, device.id, 'LA-DEMO-001',
    'fall', 'active',
    41.8781, -87.6298,
    JSON.stringify({ hr: 110, spo2: 94, bp: '160/95' })
  );

  const packet = buildPatientPacket(device.patient_id);
  const pcr = packet ? generatePCR(alertId, packet) : null;
  if (pcr) {
    db.prepare('UPDATE emergency_alerts SET pcr_generated=1, pcr_data=? WHERE id=?').run(JSON.stringify(pcr), alertId);
  }

  const io = (req as any).io;
  if (io) {
    io.to('dispatch').emit('emergency:alert', {
      alertId, alertType: 'fall', deviceType: device.device_type, deviceName: device.device_name,
      patient: packet?.patient, location: { latitude: 41.8781, longitude: -87.6298 },
      vitals: { hr: 110, spo2: 94, bp: '160/95' },
      packet, pcr, timestamp: new Date().toISOString(),
    });
  }

  res.status(201).json({ alertId, packet, pcr });
});

export default router;
