const multer = require('multer');
const path = require('path');
const config = require('../config/config');
const StorageManager = require('./storage');

// Configure storage
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    await StorageManager.ensureUploadDir();
    cb(null, config.storage.uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = StorageManager.generateFilename(file.originalname);
    cb(null, uniqueName);
  }
});

// File filter - accept all file types
const fileFilter = (req, file, cb) => {
  // Accept all files
  cb(null, true);
};

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.storage.maxFileSize
  },
  fileFilter: fileFilter
});

module.exports = upload;
