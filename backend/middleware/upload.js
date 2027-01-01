const crypto = require('node:crypto');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const multer = require('multer');

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const allowedImageMimeTypes = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

const allowedResumeMimeTypes = new Map([
  ['application/pdf', '.pdf'],
  ['application/msword', '.doc'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.docx'],
]);

function matchesImageMagicBytes(buf, ext) {
  if (!buf || buf.length < 12) return false;
  if (ext === '.png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (ext === '.jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.gif') {
    const hdr = buf.subarray(0, 6).toString('ascii');
    return hdr === 'GIF87a' || hdr === 'GIF89a';
  }
  if (ext === '.webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function matchesResumeMagicBytes(buf, ext) {
  if (!buf || buf.length < 8) return false;
  if (ext === '.pdf') {
    return buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (ext === '.doc') {
    // Legacy OLE2 Compound Document signature
    return (
      buf[0] === 0xd0 &&
      buf[1] === 0xcf &&
      buf[2] === 0x11 &&
      buf[3] === 0xe0 &&
      buf[4] === 0xa1 &&
      buf[5] === 0xb1 &&
      buf[6] === 0x1a &&
      buf[7] === 0xe1
    );
  }
  if (ext === '.docx') {
    // OOXML ZIP container signature
    return buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07);
  }
  return false;
}

function createMagicVerifier(verifierFn, errorMessage) {
  return async (req, res, next) => {
    if (!req.file) return next();
    const filePath = req.file.path;
    const ext = path.extname(req.file.filename || '').toLowerCase();
    let handle;
    try {
      handle = await fsp.open(filePath, 'r');
      const header = Buffer.alloc(16);
      const { bytesRead } = await handle.read(header, 0, 16, 0);
      await handle.close();
      handle = null;

      if (!verifierFn(header.subarray(0, bytesRead), ext)) {
        await fsp.rm(filePath, { force: true }).catch(() => {});
        return res.status(400).json({ error: errorMessage });
      }
      return next();
    } catch (err) {
      if (handle) await handle.close().catch(() => {});
      await fsp.rm(filePath, { force: true }).catch(() => {});
      return next(err);
    }
  };
}

const verifyImageContent = createMagicVerifier(
  matchesImageMagicBytes,
  'Uploaded file content does not match a valid PNG, JPG, WebP, or GIF image.',
);

// Automatically optimizes uploaded PNG/JPG images to WebP (skips GIF & existing WebP)
async function convertUploadedImageToWebP(req, _res, next) {
  if (!req.file) return next();
  const ext = path.extname(req.file.filename || '').toLowerCase();
  if (!['.png', '.jpg', '.jpeg'].includes(ext)) return next();

  try {
    const sharp = require('sharp');
    const sourcePath = req.file.path;
    const baseName = path.basename(req.file.filename, ext);
    const webpFilename = `${baseName}.webp`;
    const webpPath = path.join(UPLOADS_DIR, webpFilename);

    await sharp(sourcePath)
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(webpPath);

    await fsp.rm(sourcePath, { force: true }).catch(() => {});
    req.file.filename = webpFilename;
    req.file.path = webpPath;
    req.file.mimetype = 'image/webp';
  } catch {
    // Graceful fallback: keep verified original PNG/JPG if WebP conversion fails
  }
  return next();
}

const verifyResumeContent = createMagicVerifier(
  matchesResumeMagicBytes,
  'Uploaded file content does not match a valid PDF, DOC, or DOCX document.',
);

const uploadImage = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = allowedImageMimeTypes.get(file.mimetype) || '.png';
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
    if (allowedImageMimeTypes.has(file.mimetype) && (!ext || allowedExts.includes(ext))) {
      return cb(null, true);
    }
    return cb(new Error('Only PNG, JPG, WebP, and GIF images are allowed.'));
  },
});

const uploadResume = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = allowedResumeMimeTypes.get(file.mimetype) || '.pdf';
      cb(null, `resume-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = ['.pdf', '.doc', '.docx'];
    // Require BOTH valid MIME type AND matching allowed extension
    if (allowedResumeMimeTypes.has(file.mimetype) && (!ext || allowedExts.includes(ext))) {
      return cb(null, true);
    }
    return cb(new Error('Only PDF, DOC, and DOCX resume files are allowed.'));
  },
});

module.exports = {
  uploadImage,
  uploadResume,
  verifyImageContent,
  verifyResumeContent,
  convertUploadedImageToWebP,
  UPLOADS_DIR,
};
