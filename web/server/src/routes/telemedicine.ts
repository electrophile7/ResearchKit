import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/schema';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

// POST /api/telemedicine/sessions — create a session
router.post('/sessions', (req: Request, res: Response) => {
  const { patientId, providerId, chiefComplaint, scheduledAt } = req.body;
  const db = getDb();

  // For patients initiating: patientId must match their profile
  if (req.user!.role === 'patient') {
    const profile = db.prepare('SELECT id FROM patient_profiles WHERE user_id=?').get(req.user!.userId) as any;
    if (!profile || profile.id !== patientId) {
      res.status(403).json({ error: 'Cannot create session for another patient' });
      return;
    }
  }

  const id = uuidv4();
  const roomId = uuidv4();

  db.prepare(`INSERT INTO telemedicine_sessions (id,patient_id,provider_id,room_id,status,chief_complaint,scheduled_at)
    VALUES (?,?,?,?,?,?,?)`).run(
    id, patientId, providerId, roomId, 'waiting', chiefComplaint ?? null, scheduledAt ?? null
  );

  res.status(201).json({ id, roomId });
});

// GET /api/telemedicine/sessions — list sessions for user
router.get('/sessions', (req: Request, res: Response) => {
  const db = getDb();
  let sessions;

  if (req.user!.role === 'patient') {
    const profile = db.prepare('SELECT id FROM patient_profiles WHERE user_id=?').get(req.user!.userId) as any;
    if (!profile) { res.json([]); return; }
    sessions = db.prepare(`
      SELECT ts.*, u.first_name as provider_first, u.last_name as provider_last
      FROM telemedicine_sessions ts
      JOIN users u ON u.id=ts.provider_id
      WHERE ts.patient_id=? ORDER BY ts.created_at DESC
    `).all(profile.id);
  } else {
    sessions = db.prepare(`
      SELECT ts.*, u.first_name as patient_first, u.last_name as patient_last
      FROM telemedicine_sessions ts
      JOIN patient_profiles pp ON pp.id=ts.patient_id
      JOIN users u ON u.id=pp.user_id
      WHERE ts.provider_id=? ORDER BY ts.created_at DESC
    `).all(req.user!.userId);
  }

  res.json(sessions);
});

// GET /api/telemedicine/sessions/:id
router.get('/sessions/:id', (req: Request, res: Response) => {
  const db = getDb();
  const session = db.prepare('SELECT * FROM telemedicine_sessions WHERE id=?').get(req.params.id) as any;
  if (!session) { res.status(404).json({ error: 'Session not found' }); return; }
  res.json(session);
});

// PATCH /api/telemedicine/sessions/:id — update status
router.patch('/sessions/:id', (req: Request, res: Response) => {
  const { status, notes } = req.body;
  const db = getDb();
  const session = db.prepare('SELECT * FROM telemedicine_sessions WHERE id=?').get(req.params.id) as any;
  if (!session) { res.status(404).json({ error: 'Session not found' }); return; }

  let startedAt = null;
  let endedAt = null;
  if (status === 'active' && !session.started_at) startedAt = new Date().toISOString();
  if (status === 'completed' || status === 'cancelled') endedAt = new Date().toISOString();

  db.prepare(`UPDATE telemedicine_sessions SET
    status=COALESCE(?,status), notes=COALESCE(?,notes),
    started_at=COALESCE(?,started_at), ended_at=COALESCE(?,ended_at)
    WHERE id=?`).run(status, notes, startedAt, endedAt, req.params.id);

  const io = (req as any).io;
  if (io) {
    io.to(`room:${session.room_id}`).emit('session:updated', { sessionId: req.params.id, status });
  }

  res.json({ success: true });
});

// GET /api/telemedicine/providers — list available providers
router.get('/providers', (req: Request, res: Response) => {
  const rows = getDb().prepare(
    'SELECT id, first_name, last_name, email, phone FROM users WHERE role="provider" ORDER BY first_name'
  ).all();
  res.json(rows);
});

// GET /api/telemedicine/waiting-room — provider sees their queue
router.get('/waiting-room', requireRole('provider', 'admin'), (req: Request, res: Response) => {
  const sessions = getDb().prepare(`
    SELECT ts.*, u.first_name as patient_first, u.last_name as patient_last, pp.date_of_birth
    FROM telemedicine_sessions ts
    JOIN patient_profiles pp ON pp.id=ts.patient_id
    JOIN users u ON u.id=pp.user_id
    WHERE ts.provider_id=? AND ts.status IN ('waiting','active')
    ORDER BY ts.created_at ASC
  `).all(req.user!.userId);
  res.json(sessions);
});

export default router;
