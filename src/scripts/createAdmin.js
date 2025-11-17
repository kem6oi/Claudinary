const bcrypt = require('bcrypt');
const { pool } = require('../config/database');

const createAdminUser = async () => {
  const client = await pool.connect();

  try {
    // Default admin credentials
    const username = process.env.ADMIN_USERNAME || 'admin';
    const password = process.env.ADMIN_PASSWORD || 'admin123';

    // Check if admin already exists
    const checkQuery = 'SELECT * FROM admin_users WHERE username = $1';
    const existing = await client.query(checkQuery, [username]);

    if (existing.rows.length > 0) {
      console.log('Admin user already exists');
      return;
    }

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create admin user
    const insertQuery = `
      INSERT INTO admin_users (username, password_hash)
      VALUES ($1, $2)
      RETURNING id, username, created_at
    `;
    const result = await client.query(insertQuery, [username, passwordHash]);

    console.log('\n✓ Admin user created successfully!');
    console.log(`  Username: ${username}`);
    console.log(`  Password: ${password}`);
    console.log('\n  ⚠️  IMPORTANT: Change the default password after first login!');
  } catch (error) {
    console.error('Error creating admin user:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

// Run the script
createAdminUser()
  .then(() => {
    console.log('\nAdmin user setup complete');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Admin user setup failed:', err);
    process.exit(1);
  });
