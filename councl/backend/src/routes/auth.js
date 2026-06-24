const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { PrismaClient } = require('@prisma/client');
const { sendVerificationEmail } = require('../services/email');
const { sendVerificationSMS } = require('../services/sms');

const prisma = new PrismaClient();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function signTokens(userId) {
  const access = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '15m' });
  const refresh = jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '30d' });
  return { access, refresh };
}

// POST /api/auth/google
router.post('/google', async (req, res, next) => {
  try {
    const { idToken } = req.body;
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { sub: googleId, email } = payload;

    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId }, { email }] },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          googleId,
          email,
          authProvider: 'GOOGLE',
          emailVerified: true,
        },
      });
    } else if (!user.googleId) {
      user = await prisma.user.update({ where: { id: user.id }, data: { googleId, emailVerified: true } });
    }

    const tokens = signTokens(user.id);
    res.json({ ...tokens, isProfileComplete: user.isProfileComplete });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/phone/send-code
router.post('/phone/send-code', [
  body('phone').isMobilePhone(),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { phone } = req.body;
    await sendVerificationSMS(phone);
    res.json({ message: 'Code sent' });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/phone/verify
router.post('/phone/verify', [
  body('phone').isMobilePhone(),
  body('code').isLength({ min: 6, max: 6 }),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { phone, code } = req.body;
    const { verifySMSCode } = require('../services/sms');
    const valid = await verifySMSCode(phone, code);
    if (!valid) return res.status(400).json({ error: 'Invalid code' });

    let user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      user = await prisma.user.create({
        data: { phone, authProvider: 'PHONE', phoneVerified: true },
      });
    } else {
      user = await prisma.user.update({ where: { id: user.id }, data: { phoneVerified: true } });
    }

    const tokens = signTokens(user.id);
    res.json({ ...tokens, isProfileComplete: user.isProfileComplete });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/email/register
router.post('/email/register', [
  body('email').isEmail().normalizeEmail(),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { email } = req.body;
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({ data: { email, authProvider: 'EMAIL' } });
    }
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    await sendVerificationEmail(email, token);
    res.json({ message: 'Verification email sent' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/email/verify?token=...
router.get('/email/verify', async (req, res, next) => {
  try {
    const { token } = req.query;
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    await prisma.user.update({ where: { id: payload.userId }, data: { emailVerified: true } });
    const tokens = signTokens(payload.userId);
    res.json({ ...tokens });
  } catch {
    res.status(400).json({ error: 'Invalid or expired token' });
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const tokens = signTokens(payload.userId);
    res.json(tokens);
  } catch {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

module.exports = router;
