const { pool } = require('../config/database');

const createTables = async () => {
  const client = await pool.connect();

  try {
    console.log('Creating database tables...');

    // Create API Keys table
    await client.query(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id SERIAL PRIMARY KEY,
        api_key VARCHAR(255) UNIQUE NOT NULL,
        project_name VARCHAR(255) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_used_at TIMESTAMP,
        usage_count INTEGER DEFAULT 0
      )
    `);
    console.log('✓ API Keys table created');

    // Create Files table
    await client.query(`
      CREATE TABLE IF NOT EXISTS files (
        id SERIAL PRIMARY KEY,
        file_id VARCHAR(255) UNIQUE NOT NULL,
        api_key_id INTEGER REFERENCES api_keys(id) ON DELETE CASCADE,
        original_name VARCHAR(512) NOT NULL,
        stored_name VARCHAR(512) NOT NULL,
        mime_type VARCHAR(255) NOT NULL,
        file_size BIGINT NOT NULL,
        file_path TEXT NOT NULL,
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_accessed_at TIMESTAMP
      )
    `);
    console.log('✓ Files table created');

    // Create indexes for better performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_api_keys_key ON api_keys(api_key);
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_files_file_id ON files(file_id);
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_files_api_key_id ON files(api_key_id);
    `);
    console.log('✓ Indexes created');

    console.log('\n✓ Database initialization completed successfully!');
  } catch (error) {
    console.error('Error creating tables:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

// Run the initialization
createTables()
  .then(() => {
    console.log('Database setup complete');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Database setup failed:', err);
    process.exit(1);
  });
