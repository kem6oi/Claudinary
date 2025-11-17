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
   * Create a new API key
   */
  static async create(projectName) {
    const apiKey = this.generateKey();
    const query = `
      INSERT INTO api_keys (api_key, project_name)
      VALUES ($1, $2)
      RETURNING *
    `;
    const result = await db.query(query, [apiKey, projectName]);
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
}

module.exports = ApiKey;
