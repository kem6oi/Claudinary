# Claudinary - Local Cloud Storage

A next-generation local cloud storage system that turns your laptop into a secure, API key-authenticated file storage server. Similar to Cloudinary, but running entirely on your own infrastructure.

## Features

- **API Key Authentication**: Secure access control using API keys
- **Multi-file Type Support**: Handle images, videos, documents, and any file type
- **PostgreSQL Backend**: Robust database for metadata and API key management
- **RESTful API**: Clean, intuitive endpoints for all operations
- **File Management**: Upload, download, list, and delete files
- **Usage Analytics**: Track API key usage and storage statistics
- **Scalable Architecture**: Well-organized codebase ready for future enhancements

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Claudinary
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up PostgreSQL database**
   ```bash
   # Create a new database
   createdb claudinary

   # Or using psql
   psql -U postgres
   CREATE DATABASE claudinary;
   \q
   ```

4. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your configuration:
   ```env
   PORT=3000
   NODE_ENV=development

   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=claudinary
   DB_USER=postgres
   DB_PASSWORD=your_password_here

   UPLOAD_DIR=./uploads
   MAX_FILE_SIZE=104857600

   API_BASE_URL=http://localhost:3000
   ```

5. **Initialize the database**
   ```bash
   npm run init-db
   ```

6. **Start the server**
   ```bash
   # Development mode (with auto-reload)
   npm run dev

   # Production mode
   npm start
   ```

## API Documentation

### Base URL
```
http://localhost:3000
```

### Authentication
All file operations require an API key. Include it in your requests using one of these methods:
- Header: `X-API-Key: your_api_key_here`
- Header: `Authorization: Bearer your_api_key_here`

---

## API Endpoints

### API Key Management

#### Create API Key
```http
POST /api/keys/create
Content-Type: application/json

{
  "projectName": "My Project"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "apiKey": "ck_1234567890abcdef...",
    "projectName": "My Project",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "message": "API key created successfully. Store it securely, it cannot be retrieved again."
  }
}
```

#### Validate API Key
```http
GET /api/keys/validate
X-API-Key: your_api_key_here
```

#### Get API Key Stats
```http
GET /api/keys/stats
X-API-Key: your_api_key_here
```

**Response:**
```json
{
  "success": true,
  "data": {
    "projectName": "My Project",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "lastUsedAt": "2024-01-01T12:00:00.000Z",
    "usageCount": 42,
    "totalFiles": 10,
    "totalStorageUsed": 5242880,
    "isActive": true
  }
}
```

#### List All API Keys
```http
GET /api/keys/list
```

#### Revoke API Key
```http
POST /api/keys/revoke
Content-Type: application/json

{
  "apiKey": "ck_1234567890abcdef..."
}
```

---

### File Operations

#### Upload Single File
```http
POST /api/files/upload
X-API-Key: your_api_key_here
Content-Type: multipart/form-data

file: <binary file data>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "fileId": "550e8400-e29b-41d4-a716-446655440000",
    "url": "http://localhost:3000/api/files/550e8400-e29b-41d4-a716-446655440000",
    "originalName": "photo.jpg",
    "mimeType": "image/jpeg",
    "size": 1048576,
    "sizeFormatted": "1 MB",
    "uploadedAt": "2024-01-01T12:00:00.000Z"
  }
}
```

#### Upload Multiple Files
```http
POST /api/files/upload-multiple
X-API-Key: your_api_key_here
Content-Type: multipart/form-data

files: <binary file data>
files: <binary file data>
```

#### Download File
```http
GET /api/files/:fileId
```

This endpoint returns the actual file (no authentication required for public access).

#### Get File Info
```http
GET /api/files/:fileId/info
X-API-Key: your_api_key_here
```

#### List All Files
```http
GET /api/files?limit=100&offset=0
X-API-Key: your_api_key_here
```

**Response:**
```json
{
  "success": true,
  "data": {
    "files": [
      {
        "fileId": "550e8400-e29b-41d4-a716-446655440000",
        "originalName": "photo.jpg",
        "mimeType": "image/jpeg",
        "size": 1048576,
        "sizeFormatted": "1 MB",
        "uploadedAt": "2024-01-01T12:00:00.000Z",
        "url": "http://localhost:3000/api/files/550e8400-e29b-41d4-a716-446655440000"
      }
    ],
    "pagination": {
      "limit": 100,
      "offset": 0,
      "total": 1
    },
    "stats": {
      "totalFiles": 1,
      "totalSize": 1048576,
      "totalSizeFormatted": "1 MB"
    }
  }
}
```

#### Delete File
```http
DELETE /api/files/:fileId
X-API-Key: your_api_key_here
```

---

## Usage Examples

### JavaScript/Node.js

```javascript
const FormData = require('form-data');
const fs = require('fs');
const axios = require('axios');

const API_KEY = 'your_api_key_here';
const BASE_URL = 'http://localhost:3000';

// Upload a file
async function uploadFile(filePath) {
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath));

  const response = await axios.post(`${BASE_URL}/api/files/upload`, form, {
    headers: {
      ...form.getHeaders(),
      'X-API-Key': API_KEY
    }
  });

  return response.data;
}

// List files
async function listFiles() {
  const response = await axios.get(`${BASE_URL}/api/files`, {
    headers: { 'X-API-Key': API_KEY }
  });

  return response.data;
}

// Delete file
async function deleteFile(fileId) {
  const response = await axios.delete(`${BASE_URL}/api/files/${fileId}`, {
    headers: { 'X-API-Key': API_KEY }
  });

  return response.data;
}
```

### cURL

```bash
# Create API key
curl -X POST http://localhost:3000/api/keys/create \
  -H "Content-Type: application/json" \
  -d '{"projectName": "My Project"}'

# Upload file
curl -X POST http://localhost:3000/api/files/upload \
  -H "X-API-Key: your_api_key_here" \
  -F "file=@/path/to/file.jpg"

# List files
curl http://localhost:3000/api/files \
  -H "X-API-Key: your_api_key_here"

# Download file
curl http://localhost:3000/api/files/FILE_ID \
  -o downloaded_file.jpg

# Delete file
curl -X DELETE http://localhost:3000/api/files/FILE_ID \
  -H "X-API-Key: your_api_key_here"
```

### Python

```python
import requests

API_KEY = 'your_api_key_here'
BASE_URL = 'http://localhost:3000'

# Upload file
def upload_file(file_path):
    headers = {'X-API-Key': API_KEY}
    files = {'file': open(file_path, 'rb')}
    response = requests.post(f'{BASE_URL}/api/files/upload',
                           headers=headers,
                           files=files)
    return response.json()

# List files
def list_files():
    headers = {'X-API-Key': API_KEY}
    response = requests.get(f'{BASE_URL}/api/files', headers=headers)
    return response.json()
```

---

## Project Structure

```
Claudinary/
├── src/
│   ├── config/
│   │   ├── config.js          # Application configuration
│   │   └── database.js        # Database connection pool
│   ├── middleware/
│   │   ├── auth.js            # API key authentication
│   │   └── errorHandler.js   # Global error handling
│   ├── models/
│   │   ├── ApiKey.js          # API key model
│   │   └── File.js            # File model
│   ├── routes/
│   │   ├── apiKeys.js         # API key routes
│   │   └── files.js           # File operation routes
│   ├── scripts/
│   │   └── initDatabase.js   # Database initialization
│   ├── utils/
│   │   ├── storage.js         # Storage management utilities
│   │   └── upload.js          # Multer upload configuration
│   └── server.js              # Main application entry point
├── uploads/                   # File storage directory (created automatically)
├── .env                       # Environment variables
├── .env.example              # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

## Database Schema

### api_keys
| Column | Type | Description |
|--------|------|-------------|
| id | SERIAL | Primary key |
| api_key | VARCHAR(255) | Unique API key |
| project_name | VARCHAR(255) | Project identifier |
| is_active | BOOLEAN | Active status |
| created_at | TIMESTAMP | Creation timestamp |
| last_used_at | TIMESTAMP | Last usage timestamp |
| usage_count | INTEGER | Total API calls |

### files
| Column | Type | Description |
|--------|------|-------------|
| id | SERIAL | Primary key |
| file_id | VARCHAR(255) | Unique file identifier (UUID) |
| api_key_id | INTEGER | Foreign key to api_keys |
| original_name | VARCHAR(512) | Original filename |
| stored_name | VARCHAR(512) | Stored filename |
| mime_type | VARCHAR(255) | File MIME type |
| file_size | BIGINT | File size in bytes |
| file_path | TEXT | Full file path |
| uploaded_at | TIMESTAMP | Upload timestamp |
| last_accessed_at | TIMESTAMP | Last access timestamp |

## Exposing to the Internet

To make your server accessible from the internet:

### Option 1: Using ngrok (Recommended for testing)
```bash
# Install ngrok
npm install -g ngrok

# Expose your local server
ngrok http 3000
```

### Option 2: Port Forwarding
1. Configure your router to forward external port to internal port 3000
2. Update your firewall to allow incoming connections on port 3000
3. Use your public IP address or domain name

### Option 3: Reverse Proxy (Nginx/Apache)
Set up a reverse proxy on a server with a static IP/domain pointing to your laptop.

### Option 4: Cloud Services
- Deploy to AWS EC2, DigitalOcean, or similar
- Use a service like Cloudflare Tunnel

**Important Security Notes:**
- Always use HTTPS in production (consider Let's Encrypt)
- Set strong database passwords
- Implement rate limiting
- Add admin authentication for sensitive endpoints
- Regular security updates

## Development

```bash
# Install nodemon for development
npm install -g nodemon

# Run in development mode
npm run dev
```

## Future Enhancements

- [ ] Image transformation and optimization
- [ ] File versioning
- [ ] CDN integration
- [ ] Usage quotas per API key
- [ ] Admin dashboard
- [ ] Webhook notifications
- [ ] File encryption at rest
- [ ] S3-compatible API
- [ ] Rate limiting
- [ ] Batch operations

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT

## Support

For issues and questions, please open an issue on the repository.
