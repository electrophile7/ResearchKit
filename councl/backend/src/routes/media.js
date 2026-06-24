const express = require('express');
const router = express.Router();
const multer = require('multer');
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { v4: uuidv4 } = require('uuid');
const { PrismaClient } = require('@prisma/client');
const { requireAuth } = require('../middleware/auth');

const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// POST /api/media/upload - upload photo/video
router.post('/upload', requireAuth, upload.single('file'), async (req, res, next) => {
  try {
    const profile = await prisma.profile.findUnique({ where: { userId: req.user.id } });
    if (!profile) return res.status(400).json({ error: 'Profile not found' });

    const existingMedia = await prisma.profileMedia.count({ where: { profileId: profile.id } });
    if (existingMedia >= 5) return res.status(400).json({ error: 'Maximum 5 media items' });

    const file = req.file;
    const ext = file.originalname.split('.').pop().toLowerCase();
    const key = `profiles/${req.user.id}/${uuidv4()}.${ext}`;
    const type = file.mimetype.startsWith('video/') ? 'video' : 'photo';

    await s3.send(new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }));

    const url = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
    const order = parseInt(req.body.order) || existingMedia;

    const media = await prisma.profileMedia.create({
      data: { profileId: profile.id, url, type, order },
    });

    res.json(media);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/media/:mediaId
router.delete('/:mediaId', requireAuth, async (req, res, next) => {
  try {
    const profile = await prisma.profile.findUnique({ where: { userId: req.user.id } });
    const media = await prisma.profileMedia.findFirst({
      where: { id: req.params.mediaId, profileId: profile?.id },
    });
    if (!media) return res.status(404).json({ error: 'Media not found' });

    // Extract S3 key from URL
    const key = media.url.split('.amazonaws.com/')[1];
    await s3.send(new DeleteObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key }));

    await prisma.profileMedia.delete({ where: { id: media.id } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// PUT /api/media/reorder - update display order
router.put('/reorder', requireAuth, async (req, res, next) => {
  try {
    const { order } = req.body; // [{ id, order }]
    const profile = await prisma.profile.findUnique({ where: { userId: req.user.id } });
    await Promise.all(
      order.map(item =>
        prisma.profileMedia.updateMany({
          where: { id: item.id, profileId: profile.id },
          data: { order: item.order },
        })
      )
    );
    res.json({ reordered: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
