import multer from 'multer';
import crypto from 'crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { httpError } from '../utils/helpers.js';

// Cloudflare R2 client (S3-compatible)
const r2 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT, // e.g. https://<account-id>.r2.cloudflarestorage.com
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  },
});

const BUCKET = process.env.R2_BUCKET || 'otaflick-evidence';
const PUBLIC_URL = process.env.R2_PUBLIC_URL || ''; // e.g. https://cdn.otaflick.com

// Store file in memory (multer) then upload to R2
const storage = multer.memoryStorage();

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf']);

export const uploadEvidence = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.has(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, GIF, WebP images and PDFs are allowed'));
  },
}).single('file');

// Upload a file buffer to R2 and return the public URL
export async function uploadToR2(file) {
  if (!process.env.R2_ENDPOINT || !process.env.R2_ACCESS_KEY_ID) {
    throw httpError(500, 'R2 storage not configured — set R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL in backend/.env');
  }
  const ext = (file.originalname.match(/\.[^.]+$/)?.[0] || '').toLowerCase();
  const key = `evidence/${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;

  await r2.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
  }));

  // Return public URL (via custom domain or R2.dev public bucket)
  return `${PUBLIC_URL.replace(/\/$/, '')}/${key}`;
}

export { BUCKET };
