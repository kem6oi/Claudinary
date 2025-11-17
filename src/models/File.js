const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class File {
  /**
   * Create a new file record
   */
  static async create(fileData) {
    const fileId = uuidv4();
    const query = `
      INSERT INTO files (
        file_id, api_key_id, original_name, stored_name,
        mime_type, file_size, file_path
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    const values = [
      fileId,
      fileData.apiKeyId,
      fileData.originalName,
      fileData.storedName,
      fileData.mimeType,
      fileData.fileSize,
      fileData.filePath
    ];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  /**
   * Find file by file ID
   */
  static async findById(fileId) {
    const query = `
      SELECT f.*, ak.api_key, ak.project_name
      FROM files f
      JOIN api_keys ak ON f.api_key_id = ak.id
      WHERE f.file_id = $1
    `;
    const result = await db.query(query, [fileId]);
    return result.rows[0];
  }

  /**
   * Find file by file ID and API key (for authorization)
   */
  static async findByIdAndApiKey(fileId, apiKeyId) {
    const query = `
      SELECT * FROM files
      WHERE file_id = $1 AND api_key_id = $2
    `;
    const result = await db.query(query, [fileId, apiKeyId]);
    return result.rows[0];
  }

  /**
   * List all files for an API key
   */
  static async listByApiKey(apiKeyId, limit = 100, offset = 0) {
    const query = `
      SELECT * FROM files
      WHERE api_key_id = $1
      ORDER BY uploaded_at DESC
      LIMIT $2 OFFSET $3
    `;
    const result = await db.query(query, [apiKeyId, limit, offset]);
    return result.rows;
  }

  /**
   * Update last accessed timestamp
   */
  static async updateLastAccessed(fileId) {
    const query = `
      UPDATE files
      SET last_accessed_at = CURRENT_TIMESTAMP
      WHERE file_id = $1
    `;
    await db.query(query, [fileId]);
  }

  /**
   * Delete a file record
   */
  static async delete(fileId, apiKeyId) {
    const query = `
      DELETE FROM files
      WHERE file_id = $1 AND api_key_id = $2
      RETURNING *
    `;
    const result = await db.query(query, [fileId, apiKeyId]);
    return result.rows[0];
  }

  /**
   * Get total file count and storage for an API key
   */
  static async getStatsByApiKey(apiKeyId) {
    const query = `
      SELECT
        COUNT(*) as file_count,
        COALESCE(SUM(file_size), 0) as total_size
      FROM files
      WHERE api_key_id = $1
    `;
    const result = await db.query(query, [apiKeyId]);
    return result.rows[0];
  }
}

module.exports = File;
