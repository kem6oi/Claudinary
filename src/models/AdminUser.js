const db = require('../config/database');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

class AdminUser {
  /**
   * Find admin user by username
   */
  static async findByUsername(username) {
    const query = 'SELECT * FROM admin_users WHERE username = $1';
    const result = await db.query(query, [username]);
    return result.rows[0];
  }

  /**
   * Verify password
   */
  static async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Generate authentication token
   */
  static generateToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Update last login
   */
  static async updateLastLogin(userId) {
    const query = `
      UPDATE admin_users
      SET last_login_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `;
    await db.query(query, [userId]);
  }

  /**
   * Authenticate admin user
   */
  static async authenticate(username, password) {
    const user = await this.findByUsername(username);

    if (!user) {
      return null;
    }

    const isValidPassword = await this.verifyPassword(password, user.password_hash);

    if (!isValidPassword) {
      return null;
    }

    await this.updateLastLogin(user.id);

    return {
      id: user.id,
      username: user.username,
      token: this.generateToken()
    };
  }
}

module.exports = AdminUser;
