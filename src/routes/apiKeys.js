const express = require('express');
const router = express.Router();
const ApiKey = require('../models/ApiKey');
const { authenticate } = require('../middleware/auth');

/**
 * Create a new API key
 * POST /api/keys/create
 * Body: { projectName: string }
 */
router.post('/create', async (req, res, next) => {
  try {
    const { projectName } = req.body;

    if (!projectName) {
      return res.status(400).json({
        success: false,
        error: 'Project name is required'
      });
    }

    const apiKey = await ApiKey.create(projectName);

    res.status(201).json({
      success: true,
      data: {
        apiKey: apiKey.api_key,
        projectName: apiKey.project_name,
        createdAt: apiKey.created_at,
        message: 'API key created successfully. Store it securely, it cannot be retrieved again.'
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get API key stats
 * GET /api/keys/stats
 * Requires authentication
 */
router.get('/stats', authenticate, async (req, res, next) => {
  try {
    const stats = await ApiKey.getStats(req.apiKey.api_key);

    res.json({
      success: true,
      data: {
        projectName: stats.project_name,
        createdAt: stats.created_at,
        lastUsedAt: stats.last_used_at,
        usageCount: stats.usage_count,
        totalFiles: parseInt(stats.total_files),
        totalStorageUsed: parseInt(stats.total_storage_used),
        isActive: stats.is_active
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

module.exports = router;
