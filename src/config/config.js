require('dotenv').config();
const path = require('path');

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',

  database: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    name: process.env.DB_NAME || 'claudinary',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
  },

  storage: {
    uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads'),
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 104857600, // 100MB default
  },

  api: {
    baseUrl: process.env.API_BASE_URL || 'http://localhost:3000',
  }
};
