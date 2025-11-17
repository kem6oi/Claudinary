# Quick Start Guide

Get Claudinary running in 5 minutes!

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Set Up PostgreSQL

Make sure PostgreSQL is running and create a database:

```bash
# Using createdb command
createdb claudinary

# Or using psql
psql -U postgres -c "CREATE DATABASE claudinary;"
```

## Step 3: Configure Environment

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and set your database password
# nano .env  or  vim .env
```

Minimum required settings in `.env`:
```env
DB_PASSWORD=your_postgres_password
```

## Step 4: Initialize Database

```bash
npm run init-db
```

You should see:
```
✓ API Keys table created
✓ Files table created
✓ Indexes created
✓ Database initialization completed successfully!
```

## Step 5: Start Server

```bash
# For development
npm run dev

# Or for production
npm start
```

You should see:
```
╔═══════════════════════════════════════════════════╗
║   Claudinary - Local Cloud Storage                ║
║   Server running on port 3000                     ║
╚═══════════════════════════════════════════════════╝
```

## Step 6: Test It Out!

### Create an API Key

```bash
curl -X POST http://localhost:3000/api/keys/create \
  -H "Content-Type: application/json" \
  -d '{"projectName": "Test Project"}'
```

Save the API key from the response!

### Upload a File

```bash
# Replace YOUR_API_KEY with the key from above
curl -X POST http://localhost:3000/api/files/upload \
  -H "X-API-Key: YOUR_API_KEY" \
  -F "file=@/path/to/your/file.jpg"
```

### View Your Files

```bash
curl http://localhost:3000/api/files \
  -H "X-API-Key: YOUR_API_KEY"
```

### Access a File

Open in browser:
```
http://localhost:3000/api/files/FILE_ID
```

## Next Steps

- Read the full [README.md](README.md) for all API endpoints
- Set up ngrok to expose your server to the internet
- Integrate with your web applications
- Explore the codebase and customize as needed

## Troubleshooting

**Database connection failed?**
- Check PostgreSQL is running: `pg_isready`
- Verify database exists: `psql -U postgres -l | grep claudinary`
- Check credentials in `.env`

**Port 3000 already in use?**
- Change PORT in `.env` to a different port (e.g., 3001)

**Can't upload files?**
- Check disk space
- Verify uploads directory is writable
- Check MAX_FILE_SIZE in `.env`

## Support

For more help, see the [README.md](README.md) or open an issue.
