const express = require('express');
const router = express.Router();
const path = require('path');
const File = require('../models/File');
const ApiKey = require('../models/ApiKey');
const upload = require('../utils/upload');
const StorageManager = require('../utils/storage');
const ImageTransform = require('../utils/imageTransform');
const { authenticate } = require('../middleware/auth');
const { checkQuota } = require('../middleware/quota');
const config = require('../config/config');

/**
 * Upload a file
 * POST /api/files/upload
 */
router.post('/upload', authenticate, upload.single('file'), checkQuota, async (req, res, next) => {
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

    // Increment usage quota
    await ApiKey.incrementUsage(req.apiKey.id, req.file.size);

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
        uploadedAt: fileRecord.uploaded_at,
        isImage: ImageTransform.isImage(fileRecord.mime_type)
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
router.post('/upload-multiple', authenticate, upload.array('files', 10), checkQuota, async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No files provided'
      });
    }

    const uploadedFiles = [];
    let totalSize = 0;

    for (const file of req.files) {
      const fileRecord = await File.create({
        apiKeyId: req.apiKey.id,
        originalName: file.originalname,
        storedName: file.filename,
        mimeType: file.mimetype,
        fileSize: file.size,
        filePath: file.path
      });

      totalSize += file.size;

      uploadedFiles.push({
        fileId: fileRecord.file_id,
        url: `${config.api.baseUrl}/api/files/${fileRecord.file_id}`,
        originalName: fileRecord.original_name,
        mimeType: fileRecord.mime_type,
        size: fileRecord.file_size,
        sizeFormatted: StorageManager.formatFileSize(fileRecord.file_size),
        isImage: ImageTransform.isImage(fileRecord.mime_type)
      });
    }

    // Increment usage quota for all files
    await ApiKey.incrementUsage(req.apiKey.id, totalSize);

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

    // Decrement usage quota
    await ApiKey.decrementUsage(req.apiKey.id, file.file_size);

    res.json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Transform an image
 * POST /api/files/:fileId/transform
 * Query params: width, height, fit, format, quality, grayscale, blur, rotate, flip, flop
 */
router.post('/:fileId/transform', authenticate, async (req, res, next) => {
  try {
    const { fileId } = req.params;

    const file = await File.findByIdAndApiKey(fileId, req.apiKey.id);

    if (!file) {
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    // Check if file is an image
    if (!ImageTransform.isImage(file.mime_type)) {
      return res.status(400).json({
        success: false,
        error: 'File is not an image'
      });
    }

    // Transform the image
    const transformOptions = {
      width: req.query.width || req.body.width,
      height: req.query.height || req.body.height,
      fit: req.query.fit || req.body.fit,
      format: req.query.format || req.body.format,
      quality: req.query.quality || req.body.quality,
      grayscale: req.query.grayscale === 'true' || req.body.grayscale === true,
      blur: req.query.blur || req.body.blur,
      rotate: req.query.rotate || req.body.rotate,
      flip: req.query.flip === 'true' || req.body.flip === true,
      flop: req.query.flop === 'true' || req.body.flop === true
    };

    const result = await ImageTransform.transform(file.file_path, transformOptions);

    res.json({
      success: true,
      data: {
        originalFileId: fileId,
        transformedUrl: `${config.api.baseUrl}/api/files/transformed/${result.filename}`,
        size: result.size,
        sizeFormatted: StorageManager.formatFileSize(result.size),
        format: result.format,
        transformations: result.transformations
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get transformed image
 * GET /api/files/transformed/:filename
 */
router.get('/transformed/:filename', async (req, res, next) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(ImageTransform.getTransformDir(), filename);

    res.sendFile(path.resolve(filePath));
  } catch (error) {
    next(error);
  }
});

/**
 * Generate thumbnail
 * GET /api/files/:fileId/thumbnail
 * Query param: size (default 200)
 */
router.get('/:fileId/thumbnail', async (req, res, next) => {
  try {
    const { fileId } = req.params;
    const size = parseInt(req.query.size) || 200;

    const file = await File.findById(fileId);

    if (!file) {
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    // Check if file is an image
    if (!ImageTransform.isImage(file.mime_type)) {
      return res.status(400).json({
        success: false,
        error: 'File is not an image'
      });
    }

    // Generate thumbnail
    const result = await ImageTransform.generateThumbnail(file.file_path, size);

    // Send the thumbnail file
    res.sendFile(path.resolve(result.path));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
