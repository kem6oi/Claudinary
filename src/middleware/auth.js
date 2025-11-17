const ApiKey = require('../models/ApiKey');

/**
 * Middleware to authenticate requests using API key
 */
const authenticate = async (req, res, next) => {
  try {
    // Get API key from header
    const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');

    if (!apiKey) {
      return res.status(401).json({
        success: false,
        error: 'API key is required. Provide it in X-API-Key header or Authorization header.'
      });
    }

    // Validate API key
    const apiKeyRecord = await ApiKey.findByKey(apiKey);

    if (!apiKeyRecord) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or inactive API key'
      });
    }

    // Update last used timestamp
    await ApiKey.updateLastUsed(apiKeyRecord.id);

    // Attach API key info to request
    req.apiKey = apiKeyRecord;

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication failed'
    });
  }
};

module.exports = { authenticate };
