const multer = require('multer');
const config = require('../config');
const StoredFile = require('../models/StoredFile');
const { HttpError } = require('../utils/http');

/** PDF and image uploads for policy and group documents, held in memory then saved to MongoDB. */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.uploadLimitBytes, files: 1 },
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype === 'application/pdf' || /^image\/(png|jpeg|webp|gif)$/.test(file.mimetype);
    cb(ok ? null : new HttpError(400, 'Only PDF and image files are allowed'), ok);
  },
});

async function storeFile(file, user) {
  const saved = await StoredFile.create({ name: file.originalname, mimeType: file.mimetype, size: file.size, data: file.buffer, uploadedBy: user && user._id });
  return { fileId: String(saved._id), url: `/api/files/${saved._id}` };
}

async function removeFile(fileId) {
  if (fileId) await StoredFile.deleteOne({ _id: fileId }).catch(() => {});
}

module.exports = { upload, storeFile, removeFile };
