const { pool } = require('../config/database');

const createTables = async () => {
  const client = await pool.connect();

  try {
    console.log('Creating database tables...');

    // Create API Keys table with quotas
    await client.query(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id SERIAL PRIMARY KEY,
        api_key VARCHAR(255) UNIQUE NOT NULL,
        project_name VARCHAR(255) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_used_at TIMESTAMP,
        usage_count INTEGER DEFAULT 0,
        max_storage BIGINT DEFAULT 1073741824,
        max_files INTEGER DEFAULT 1000,
        current_storage BIGINT DEFAULT 0,
        current_files INTEGER DEFAULT 0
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

    // Create Admin Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_login_at TIMESTAMP
      )
    `);
    console.log('✓ Admin Users table created');

    // Create Image Transformations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS image_transformations (
        id SERIAL PRIMARY KEY,
        file_id VARCHAR(255) REFERENCES files(file_id) ON DELETE CASCADE,
        transformation_params JSONB NOT NULL,
        transformed_path TEXT NOT NULL,
        file_size BIGINT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Image Transformations table created');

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
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_transformations_file_id ON image_transformations(file_id);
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
