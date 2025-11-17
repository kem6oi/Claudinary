const express = require('express');
const router = express.Router();
const path = require('path');
const File = require('../models/File');
const upload = require('../utils/upload');
const StorageManager = require('../utils/storage');
const { authenticate } = require('../middleware/auth');
const config = require('../config/config');

/**
 * Upload a file
 * POST /api/files/upload
 */
router.post('/upload', authenticate, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file provided'
      });
    }

    // Create file record in database
    const fileRecord = await File.create({
      apiKeyId: req.apiKey.id,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      filePath: req.file.path
    });

    const fileUrl = `${config.api.baseUrl}/api/files/${fileRecord.file_id}`;

    res.status(201).json({
      success: true,
      data: {
        fileId: fileRecord.file_id,
        url: fileUrl,
        originalName: fileRecord.original_name,
        mimeType: fileRecord.mime_type,
        size: fileRecord.file_size,
        sizeFormatted: StorageManager.formatFileSize(fileRecord.file_size),
        uploadedAt: fileRecord.uploaded_at
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Upload multiple files
 * POST /api/files/upload-multiple
 */
router.post('/upload-multiple', authenticate, upload.array('files', 10), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No files provided'
      });
    }

    const uploadedFiles = [];

    for (const file of req.files) {
      const fileRecord = await File.create({
        apiKeyId: req.apiKey.id,
        originalName: file.originalname,
        storedName: file.filename,
        mimeType: file.mimetype,
        fileSize: file.size,
        filePath: file.path
      });

      uploadedFiles.push({
        fileId: fileRecord.file_id,
        url: `${config.api.baseUrl}/api/files/${fileRecord.file_id}`,
        originalName: fileRecord.original_name,
        mimeType: fileRecord.mime_type,
        size: fileRecord.file_size,
        sizeFormatted: StorageManager.formatFileSize(fileRecord.file_size)
      });
    }

    res.status(201).json({
      success: true,
      data: {
        count: uploadedFiles.length,
        files: uploadedFiles
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get file by ID (download)
 * GET /api/files/:fileId
 */
router.get('/:fileId', async (req, res, next) => {
  try {
    const { fileId } = req.params;

    const file = await File.findById(fileId);

    if (!file) {
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    // Update last accessed
    await File.updateLastAccessed(fileId);

    // Send file
    res.sendFile(path.resolve(file.file_path));
  } catch (error) {
    next(error);
  }
});

/**
 * Get file info (metadata)
 * GET /api/files/:fileId/info
 */
router.get('/:fileId/info', authenticate, async (req, res, next) => {
  try {
    const { fileId } = req.params;

    const file = await File.findByIdAndApiKey(fileId, req.apiKey.id);

    if (!file) {
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    res.json({
      success: true,
      data: {
        fileId: file.file_id,
        originalName: file.original_name,
        mimeType: file.mime_type,
        size: file.file_size,
        sizeFormatted: StorageManager.formatFileSize(file.file_size),
        uploadedAt: file.uploaded_at,
        lastAccessedAt: file.last_accessed_at,
        url: `${config.api.baseUrl}/api/files/${file.file_id}`
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * List all files for authenticated API key
 * GET /api/files
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    const files = await File.listByApiKey(req.apiKey.id, limit, offset);
    const stats = await File.getStatsByApiKey(req.apiKey.id);

    res.json({
      success: true,
      data: {
        files: files.map(file => ({
          fileId: file.file_id,
          originalName: file.original_name,
          mimeType: file.mime_type,
          size: file.file_size,
          sizeFormatted: StorageManager.formatFileSize(file.file_size),
          uploadedAt: file.uploaded_at,
          url: `${config.api.baseUrl}/api/files/${file.file_id}`
        })),
        pagination: {
          limit,
          offset,
          total: parseInt(stats.file_count)
        },
        stats: {
          totalFiles: parseInt(stats.file_count),
          totalSize: parseInt(stats.total_size),
          totalSizeFormatted: StorageManager.formatFileSize(parseInt(stats.total_size))
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Delete a file
 * DELETE /api/files/:fileId
 */
router.delete('/:fileId', authenticate, async (req, res, next) => {
  try {
    const { fileId } = req.params;

    const file = await File.findByIdAndApiKey(fileId, req.apiKey.id);

    if (!file) {
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    // Delete from storage
    await StorageManager.deleteFile(file.stored_name);

    // Delete from database
    await File.delete(fileId, req.apiKey.id);

    res.json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
