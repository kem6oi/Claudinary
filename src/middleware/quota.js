const ApiKey = require('../models/ApiKey');

/**
 * Middleware to check quotas before file upload
 */
const checkQuota = async (req, res, next) => {
  try {
    if (!req.apiKey) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    // For single file upload
    if (req.file) {
      const quotaCheck = await ApiKey.checkQuota(
        req.apiKey.id,
        req.file.size,
        1
      );

      if (!quotaCheck.allowed) {
        return res.status(403).json({
          success: false,
          error: 'Quota exceeded',
          details: quotaCheck.reason
        });
      }
    }

    // For multiple file uploads
    if (req.files && Array.isArray(req.files)) {
      const totalSize = req.files.reduce((sum, file) => sum + file.size, 0);
      const fileCount = req.files.length;

      const quotaCheck = await ApiKey.checkQuota(
        req.apiKey.id,
        totalSize,
        fileCount
      );

      if (!quotaCheck.allowed) {
        return res.status(403).json({
          success: false,
          error: 'Quota exceeded',
          details: quotaCheck.reason
        });
      }
    }

    next();
  } catch (error) {
    console.error('Quota check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check quota'
    });
  }
};

module.exports = { checkQuota };
