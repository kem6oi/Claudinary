const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const config = require('./config/config');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Import routes
const filesRoutes = require('./routes/files');
const apiKeysRoutes = require('./routes/apiKeys');

// Initialize express app
const app = express();

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS
app.use(cors());

// Compression
app.use(compression());

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging
if (config.nodeEnv === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// API info endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    name: 'Claudinary - Local Cloud Storage',
    version: '1.0.0',
    description: 'API key-based cloud storage system',
    endpoints: {
      apiKeys: {
        create: 'POST /api/keys/create',
        validate: 'GET /api/keys/validate',
        stats: 'GET /api/keys/stats',
        list: 'GET /api/keys/list',
        revoke: 'POST /api/keys/revoke'
      },
      files: {
        upload: 'POST /api/files/upload',
        uploadMultiple: 'POST /api/files/upload-multiple',
        list: 'GET /api/files',
        getFile: 'GET /api/files/:fileId',
        getFileInfo: 'GET /api/files/:fileId/info',
        delete: 'DELETE /api/files/:fileId'
      }
    }
  });
});

// Mount routes
app.use('/api/keys', apiKeysRoutes);
app.use('/api/files', filesRoutes);

// 404 handler
app.use(notFound);

// Error handler
app.use(errorHandler);

// Start server
const PORT = config.port;

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║                                                   ║
║   Claudinary - Local Cloud Storage                ║
║   Server running on port ${PORT}                     ║
║                                                   ║
║   Environment: ${config.nodeEnv.padEnd(35)}║
║   Upload Directory: ${config.storage.uploadDir.padEnd(28)}║
║   Max File Size: ${(config.storage.maxFileSize / 1024 / 1024).toFixed(0)}MB${' '.repeat(28)}║
║                                                   ║
║   API Documentation: http://localhost:${PORT}       ║
║   Health Check: http://localhost:${PORT}/health    ║
║                                                   ║
╚═══════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  process.exit(0);
});

module.exports = app;
