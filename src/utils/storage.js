const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const config = require('../config/config');

class StorageManager {
  /**
   * Ensure upload directory exists
   */
  static async ensureUploadDir() {
    try {
      await fs.access(config.storage.uploadDir);
    } catch {
      await fs.mkdir(config.storage.uploadDir, { recursive: true });
    }
  }

  /**
   * Generate a unique filename
   */
  static generateFilename(originalName) {
    const ext = path.extname(originalName);
    const hash = crypto.randomBytes(16).toString('hex');
    const timestamp = Date.now();
    return `${timestamp}-${hash}${ext}`;
  }

  /**
   * Get file path
   */
  static getFilePath(filename) {
    return path.join(config.storage.uploadDir, filename);
  }

  /**
   * Delete a file from storage
   */
  static async deleteFile(filename) {
    try {
      const filePath = this.getFilePath(filename);
      await fs.unlink(filePath);
      return true;
    } catch (error) {
      console.error('Error deleting file:', error);
      return false;
    }
  }

  /**
   * Check if file exists
   */
  static async fileExists(filename) {
    try {
      const filePath = this.getFilePath(filename);
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get file stats
   */
  static async getFileStats(filename) {
    const filePath = this.getFilePath(filename);
    return await fs.stat(filePath);
  }

  /**
   * Format file size for display
   */
  static formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }
}

module.exports = StorageManager;
