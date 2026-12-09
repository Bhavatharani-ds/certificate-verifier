const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/env');
const { supabase } = require('../config/supabase');

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);

const storage = multer.memoryStorage();

const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: config.maxFileSizeBytes,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new Error('Invalid file type. Only PDF, JPG, and PNG certificate files are permitted.'));
    }
    cb(null, true);
  },
});

/**
 * Inspects file magic bytes to verify genuine PDF, PNG, or JPEG file content
 * and prevents disguised executables or scripts.
 */
function detectFileSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
    return null;
  }

  // PDF: %PDF-
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { mimeType: 'application/pdf', ext: '.pdf' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: 'image/png', ext: '.png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: '.jpg' };
  }

  return null;
}

/**
 * Persists validated certificate bytes inside private non-public storage
 * under a randomized UUID filename.
 */
async function saveCertificateToPrivateStorage(buffer, verifiedExt, mimeType) {
  const storageRef = `${uuidv4()}${verifiedExt}`;

  if (process.env.VERCEL === '1') {
    const detectedMimeType =
      mimeType ||
      ({
        '.pdf': 'application/pdf',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
      }[verifiedExt]);
    const { error } = await supabase.storage
      .from(config.supabaseStorageBucket)
      .upload(storageRef, buffer, { contentType: detectedMimeType, upsert: false });

    if (error) {
      throw new Error(`Failed to store certificate in Supabase Storage: ${error.message}`);
    }

    return storageRef;
  }

  await fs.promises.mkdir(config.storageDir, { recursive: true });
  const fullPath = path.join(config.storageDir, storageRef);
  await fs.promises.writeFile(fullPath, buffer, { flag: 'wx' });
  return storageRef;
}

async function readCertificateFromPrivateStorage(storageRef) {
  if (typeof storageRef !== 'string' || !storageRef || path.basename(storageRef) !== storageRef) {
    throw new Error('Invalid certificate storage reference.');
  }

  if (process.env.VERCEL === '1') {
    const { data, error } = await supabase.storage
      .from(config.supabaseStorageBucket)
      .download(storageRef);

    if (error) {
      if (Number(error.statusCode) === 404 || Number(error.status) === 404) {
        return null;
      }
      throw new Error(`Failed to read certificate from Supabase Storage: ${error.message}`);
    }

    return data ? Buffer.from(await data.arrayBuffer()) : null;
  }

  const safeBase = path.basename(storageRef);
  try {
    return await fs.promises.readFile(path.join(config.storageDir, safeBase));
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

module.exports = {
  uploadMiddleware,
  detectFileSignature,
  saveCertificateToPrivateStorage,
  readCertificateFromPrivateStorage,
};
