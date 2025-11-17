const db = require('../config/database');
const crypto = require('crypto');

class ApiKey {
  /**
   * Generate a new API key
   */
  static generateKey() {
    return 'ck_' + crypto.randomBytes(32).toString('hex');
  }

  /**
   * Create a new API key with optional custom quotas
   */
  static async create(projectName, quotas = {}) {
    const apiKey = this.generateKey();
    const maxStorage = quotas.maxStorage || 1073741824; // 1GB default
    const maxFiles = quotas.maxFiles || 1000; // 1000 files default

    const query = `
      INSERT INTO api_keys (api_key, project_name, max_storage, max_files)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const result = await db.query(query, [apiKey, projectName, maxStorage, maxFiles]);
    return result.rows[0];
  }

  /**
   * Find API key by key string
   */
  static async findByKey(apiKey) {
    const query = `
      SELECT * FROM api_keys
      WHERE api_key = $1 AND is_active = true
    `;
    const result = await db.query(query, [apiKey]);
    return result.rows[0];
  }

  /**
   * Update last used timestamp and increment usage count
   */
  static async updateLastUsed(apiKeyId) {
    const query = `
      UPDATE api_keys
      SET last_used_at = CURRENT_TIMESTAMP,
          usage_count = usage_count + 1
      WHERE id = $1
    `;
    await db.query(query, [apiKeyId]);
  }

  /**
   * Revoke (deactivate) an API key
   */
  static async revoke(apiKey) {
    const query = `
      UPDATE api_keys
      SET is_active = false
      WHERE api_key = $1
      RETURNING *
    `;
    const result = await db.query(query, [apiKey]);
    return result.rows[0];
  }

  /**
   * List all API keys
   */
  static async listAll() {
    const query = `
      SELECT id, api_key, project_name, is_active, created_at, last_used_at, usage_count
      FROM api_keys
      ORDER BY created_at DESC
    `;
    const result = await db.query(query);
    return result.rows;
  }

  /**
   * Get statistics for an API key
   */
  static async getStats(apiKey) {
    const query = `
      SELECT
        ak.*,
        COUNT(f.id) as total_files,
        COALESCE(SUM(f.file_size), 0) as total_storage_used
      FROM api_keys ak
      LEFT JOIN files f ON ak.id = f.api_key_id
      WHERE ak.api_key = $1
      GROUP BY ak.id
    `;
    const result = await db.query(query, [apiKey]);
    return result.rows[0];
  }

  /**
   * Check if API key has exceeded quotas
   */
  static async checkQuota(apiKeyId, additionalSize = 0, additionalFiles = 1) {
    const query = `
      SELECT
        current_storage + $2 as new_storage,
        max_storage,
        current_files + $3 as new_files,
        max_files
      FROM api_keys
      WHERE id = $1
    `;
    const result = await db.query(query, [apiKeyId, additionalSize, additionalFiles]);

    if (!result.rows[0]) {
      return { allowed: false, reason: 'API key not found' };
    }

    const { new_storage, max_storage, new_files, max_files } = result.rows[0];

    if (new_storage > max_storage) {
      return {
        allowed: false,
        reason: `Storage quota exceeded. Limit: ${max_storage} bytes, Current: ${new_storage} bytes`
      };
    }

    if (new_files > max_files) {
      return {
        allowed: false,
        reason: `File count quota exceeded. Limit: ${max_files} files, Current: ${new_files} files`
      };
    }

    return { allowed: true };
  }

  /**
   * Increment usage after file upload
   */
  static async incrementUsage(apiKeyId, fileSize) {
    const query = `
      UPDATE api_keys
      SET current_storage = current_storage + $2,
          current_files = current_files + 1
      WHERE id = $1
    `;
    await db.query(query, [apiKeyId, fileSize]);
  }

  /**
   * Decrement usage after file deletion
   */
  static async decrementUsage(apiKeyId, fileSize) {
    const query = `
      UPDATE api_keys
      SET current_storage = GREATEST(0, current_storage - $2),
          current_files = GREATEST(0, current_files - 1)
      WHERE id = $1
    `;
    await db.query(query, [apiKeyId, fileSize]);
  }

  /**
   * Update quotas for an API key
   */
  static async updateQuotas(apiKey, quotas) {
    const query = `
      UPDATE api_keys
      SET max_storage = COALESCE($2, max_storage),
          max_files = COALESCE($3, max_files)
      WHERE api_key = $1
      RETURNING *
    `;
    const result = await db.query(query, [apiKey, quotas.maxStorage, quotas.maxFiles]);
    return result.rows[0];
  }
}

module.exports = ApiKey;
