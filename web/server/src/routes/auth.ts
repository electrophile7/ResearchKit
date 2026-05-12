import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/schema';
import { JWT_SECRET, requireAuth } from '../middleware/auth';

const router = Router();

router.post('/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password required' });
    return;
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(new Date().toISOString(), user.id);

  const token = jwt.sign(
    { userId: user.id, role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: '12h' }
  );

  const profile = db.prepare('SELECT id FROM patient_profiles WHERE user_id = ?').get(user.id) as any;

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.first_name,
      lastName: user.last_name,
      phone: user.phone,
      patientProfileId: profile?.id ?? null,
    },
  });
});

router.post('/register', (req: Request, res: Response) => {
  const { email, password, firstName, lastName, phone, role } = req.body;
  if (!email || !password || !firstName || !lastName) {
    res.status(400).json({ error: 'Required fields missing' });
    return;
  }
  const allowedRoles = ['patient', 'provider'];
  const userRole = allowedRoles.includes(role) ? role : 'patient';

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'Email already registered' });
    return;
  }

  const userId = uuidv4();
  const hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users (id,email,password_hash,role,first_name,last_name,phone) VALUES (?,?,?,?,?,?,?)').run(
    userId, email, hash, userRole, firstName, lastName, phone ?? null
  );

  if (userRole === 'patient') {
    const profileId = uuidv4();
    db.prepare('INSERT INTO patient_profiles (id,user_id) VALUES (?,?)').run(profileId, userId);
  }

  const token = jwt.sign({ userId, role: userRole, email }, JWT_SECRET, { expiresIn: '12h' });
  res.status(201).json({ token, userId, role: userRole });
});

router.get('/me', requireAuth, (req: Request, res: Response) => {
  const db = getDb();
  const user = db.prepare('SELECT id,email,role,first_name,last_name,phone FROM users WHERE id = ?').get(req.user!.userId) as any;
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const profile = db.prepare('SELECT id FROM patient_profiles WHERE user_id = ?').get(user.id) as any;
  res.json({
    id: user.id,
    email: user.email,
    role: user.role,
    firstName: user.first_name,
    lastName: user.last_name,
    phone: user.phone,
    patientProfileId: profile?.id ?? null,
  });
});

export default router;
