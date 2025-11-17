const express = require('express');
const router = express.Router();
const ApiKey = require('../models/ApiKey');
const { authenticate } = require('../middleware/auth');

/**
 * Create a new API key with optional quotas
 * POST /api/keys/create
 * Body: { projectName: string, maxStorage?: number, maxFiles?: number }
 */
router.post('/create', async (req, res, next) => {
  try {
    const { projectName, maxStorage, maxFiles } = req.body;

    if (!projectName) {
      return res.status(400).json({
        success: false,
        error: 'Project name is required'
      });
    }

    const quotas = {};
    if (maxStorage) quotas.maxStorage = parseInt(maxStorage);
    if (maxFiles) quotas.maxFiles = parseInt(maxFiles);

    const apiKey = await ApiKey.create(projectName, quotas);

    res.status(201).json({
      success: true,
      data: {
        apiKey: apiKey.api_key,
        projectName: apiKey.project_name,
        maxStorage: apiKey.max_storage,
        maxFiles: apiKey.max_files,
        createdAt: apiKey.created_at,
        message: 'API key created successfully. Store it securely, it cannot be retrieved again.'
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get API key stats with quota information
 * GET /api/keys/stats
 * Requires authentication
 */
router.get('/stats', authenticate, async (req, res, next) => {
  try {
    const stats = await ApiKey.getStats(req.apiKey.api_key);

    const StorageManager = require('../utils/storage');

    res.json({
      success: true,
      data: {
        projectName: stats.project_name,
        createdAt: stats.created_at,
        lastUsedAt: stats.last_used_at,
        usageCount: stats.usage_count,
        totalFiles: parseInt(stats.total_files),
        totalStorageUsed: parseInt(stats.total_storage_used),
        isActive: stats.is_active,
        quotas: {
          maxStorage: parseInt(stats.max_storage),
          maxFiles: parseInt(stats.max_files),
          currentStorage: parseInt(stats.current_storage),
          currentFiles: parseInt(stats.current_files),
          storageUsagePercent: Math.round((parseInt(stats.current_storage) / parseInt(stats.max_storage)) * 100),
          filesUsagePercent: Math.round((parseInt(stats.current_files) / parseInt(stats.max_files)) * 100),
          storageRemaining: parseInt(stats.max_storage) - parseInt(stats.current_storage),
          filesRemaining: parseInt(stats.max_files) - parseInt(stats.current_files),
          maxStorageFormatted: StorageManager.formatFileSize(parseInt(stats.max_storage)),
          currentStorageFormatted: StorageManager.formatFileSize(parseInt(stats.current_storage)),
          storageRemainingFormatted: StorageManager.formatFileSize(parseInt(stats.max_storage) - parseInt(stats.current_storage))
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * List all API keys (admin endpoint - no auth for demo)
 * GET /api/keys/list
 * In production, this should be protected with admin authentication
 */
router.get('/list', async (req, res, next) => {
  try {
    const apiKeys = await ApiKey.listAll();

    res.json({
      success: true,
      data: apiKeys.map(key => ({
        apiKey: key.api_key,
        projectName: key.project_name,
        isActive: key.is_active,
        createdAt: key.created_at,
        lastUsedAt: key.last_used_at,
        usageCount: key.usage_count
      }))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Revoke an API key
 * POST /api/keys/revoke
 * Body: { apiKey: string }
 */
router.post('/revoke', async (req, res, next) => {
  try {
    const { apiKey } = req.body;

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: 'API key is required'
      });
    }

    const revokedKey = await ApiKey.revoke(apiKey);

    if (!revokedKey) {
      return res.status(404).json({
        success: false,
        error: 'API key not found'
      });
    }

    res.json({
      success: true,
      message: 'API key revoked successfully'
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Validate API key (test endpoint)
 * GET /api/keys/validate
 * Requires authentication
 */
router.get('/validate', authenticate, async (req, res) => {
  res.json({
    success: true,
    data: {
      valid: true,
      projectName: req.apiKey.project_name,
      createdAt: req.apiKey.created_at
    }
  });
});

/**
 * Update quotas for an API key
 * PATCH /api/keys/quotas
 * Body: { apiKey: string, maxStorage?: number, maxFiles?: number }
 */
router.patch('/quotas', async (req, res, next) => {
  try {
    const { apiKey, maxStorage, maxFiles } = req.body;

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: 'API key is required'
      });
    }

    const quotas = {};
    if (maxStorage) quotas.maxStorage = parseInt(maxStorage);
    if (maxFiles) quotas.maxFiles = parseInt(maxFiles);

    const updated = await ApiKey.updateQuotas(apiKey, quotas);

    if (!updated) {
      return res.status(404).json({
        success: false,
        error: 'API key not found'
      });
    }

    res.json({
      success: true,
      data: {
        apiKey: updated.api_key,
        projectName: updated.project_name,
        maxStorage: updated.max_storage,
        maxFiles: updated.max_files
      },
      message: 'Quotas updated successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
