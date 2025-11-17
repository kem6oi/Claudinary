const express = require('express');
const router = express.Router();
const AdminUser = require('../models/AdminUser');
const ApiKey = require('../models/ApiKey');
const db = require('../config/database');
const { storeToken, authenticateAdmin } = require('../middleware/adminAuth');
const StorageManager = require('../utils/storage');

/**
 * Admin login
 * POST /api/admin/login
 */
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        error: 'Username and password are required'
      });
    }

    const result = await AdminUser.authenticate(username, password);

    if (!result) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Store token
    storeToken(result.token, result.id);

    res.json({
      success: true,
      data: {
        token: result.token,
        username: result.username
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get dashboard statistics
 * GET /api/admin/stats
 */
router.get('/stats', authenticateAdmin, async (req, res, next) => {
  try {
    // Get API keys count
    const keysQuery = `
      SELECT
        COUNT(*) as total_keys,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active_keys
      FROM api_keys
    `;
    const keysResult = await db.query(keysQuery);

    // Get files stats
    const filesQuery = `
      SELECT
        COUNT(*) as total_files,
        COALESCE(SUM(file_size), 0) as total_storage
      FROM files
    `;
    const filesResult = await db.query(filesQuery);

    res.json({
      success: true,
      data: {
        totalApiKeys: parseInt(keysResult.rows[0].total_keys),
        activeKeys: parseInt(keysResult.rows[0].active_keys),
        totalFiles: parseInt(filesResult.rows[0].total_files),
        totalStorage: parseInt(filesResult.rows[0].total_storage),
        totalStorageFormatted: StorageManager.formatFileSize(parseInt(filesResult.rows[0].total_storage))
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get all API keys with details
 * GET /api/admin/api-keys
 */
router.get('/api-keys', authenticateAdmin, async (req, res, next) => {
  try {
    const query = `
      SELECT
        ak.*,
        COUNT(f.id) as file_count
      FROM api_keys ak
      LEFT JOIN files f ON ak.id = f.api_key_id
      GROUP BY ak.id
      ORDER BY ak.created_at DESC
    `;
    const result = await db.query(query);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get recent files
 * GET /api/admin/recent-files
 */
router.get('/recent-files', authenticateAdmin, async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 20;

    const query = `
      SELECT
        f.*,
        ak.project_name
      FROM files f
      JOIN api_keys ak ON f.api_key_id = ak.id
      ORDER BY f.uploaded_at DESC
      LIMIT $1
    `;
    const result = await db.query(query, [limit]);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get detailed API key info
 * GET /api/admin/api-keys/:apiKey
 */
router.get('/api-keys/:apiKey', authenticateAdmin, async (req, res, next) => {
  try {
    const { apiKey } = req.params;

    const stats = await ApiKey.getStats(apiKey);

    if (!stats) {
      return res.status(404).json({
        success: false,
        error: 'API key not found'
      });
    }

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
