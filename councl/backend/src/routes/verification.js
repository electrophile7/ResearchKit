const express = require('express');
const router = express.Router();
const multer = require('multer');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { v4: uuidv4 } = require('uuid');
const { PrismaClient } = require('@prisma/client');
const { requireAuth } = require('../middleware/auth');

const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// POST /api/verification/income - submit income verification doc
router.post('/income', requireAuth, upload.single('document'), async (req, res, next) => {
  try {
    const file = req.file;
    const key = `verifications/${req.user.id}/income_${uuidv4()}.${file.originalname.split('.').pop()}`;

    await s3.send(new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }));

    const url = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

    const doc = await prisma.verificationDocument.create({
      data: { userId: req.user.id, type: 'income', documentUrl: url, status: 'pending' },
    });

    res.json({ submitted: true, documentId: doc.id });
  } catch (err) {
    next(err);
  }
});

// GET /api/verification/status
router.get('/status', requireAuth, async (req, res, next) => {
  try {
    const docs = await prisma.verificationDocument.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json(docs);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
