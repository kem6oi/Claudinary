// Simple token storage (in production, use Redis or database)
const adminTokens = new Map();

/**
 * Store admin token
 */
function storeToken(token, userId) {
  adminTokens.set(token, {
    userId,
    createdAt: Date.now()
  });
}

/**
 * Verify admin token
 */
function verifyToken(token) {
  const tokenData = adminTokens.get(token);

  if (!tokenData) {
    return false;
  }

  // Token expires after 24 hours
  const tokenAge = Date.now() - tokenData.createdAt;
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours

  if (tokenAge > maxAge) {
    adminTokens.delete(token);
    return false;
  }

  return true;
}

/**
 * Middleware to authenticate admin requests
 */
const authenticateAdmin = (req, res, next) => {
  const token = req.headers['authorization']?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Admin authentication required'
    });
  }

  if (!verifyToken(token)) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired admin token'
    });
  }

  req.adminToken = token;
  next();
};

module.exports = {
  storeToken,
  verifyToken,
  authenticateAdmin
};
