# Claudinary 2.0 - New Features

## Overview

Claudinary 2.0 introduces three major feature enhancements:
1. **Image Transformation & Optimization**
2. **Usage Quotas**
3. **Admin Dashboard**

---

## 1. Image Transformation & Optimization

Transform and optimize images on-the-fly with powerful transformation capabilities powered by Sharp.

### Features

- Resize images (width, height)
- Multiple fit modes (cover, contain, fill, inside, outside)
- Format conversion (JPEG, PNG, WebP, AVIF)
- Quality adjustment (1-100)
- Grayscale conversion
- Blur effects
- Rotation
- Flip/Flop
- Automatic thumbnail generation

### API Endpoints

#### Transform Image
```http
POST /api/files/:fileId/transform
X-API-Key: your_api_key_here
```

**Query/Body Parameters:**
- `width`: Target width in pixels
- `height`: Target height in pixels
- `fit`: Fit mode (cover, contain, fill, inside, outside)
- `format`: Output format (jpeg, png, webp, avif)
- `quality`: Quality 1-100 (default: 80)
- `grayscale`: Convert to grayscale (true/false)
- `blur`: Blur amount (0.3-1000)
- `rotate`: Rotation angle in degrees
- `flip`: Flip vertically (true/false)
- `flop`: Flip horizontally (true/false)

**Example:**
```bash
curl -X POST "http://localhost:3000/api/files/FILE_ID/transform?width=800&height=600&format=webp&quality=90" \
  -H "X-API-Key: your_api_key_here"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "originalFileId": "550e8400-e29b-41d4-a716-446655440000",
    "transformedUrl": "http://localhost:3000/api/files/transformed/1234567890-transformed-abc123.webp",
    "size": 524288,
    "sizeFormatted": "512 KB",
    "format": "webp",
    "transformations": {
      "width": 800,
      "height": 600,
      "format": "webp",
      "quality": 90
    }
  }
}
```

#### Generate Thumbnail
```http
GET /api/files/:fileId/thumbnail?size=200
```

Automatically generates and returns a square thumbnail. No authentication required.

**Example:**
```bash
curl "http://localhost:3000/api/files/FILE_ID/thumbnail?size=300"
```

### Usage Examples

#### JavaScript
```javascript
// Transform image to WebP with custom dimensions
const response = await fetch(`${BASE_URL}/api/files/${fileId}/transform`, {
  method: 'POST',
  headers: {
    'X-API-Key': apiKey,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    width: 1200,
    height: 800,
    format: 'webp',
    quality: 85,
    fit: 'cover'
  })
});

const result = await response.json();
console.log('Transformed image:', result.data.transformedUrl);
```

#### Python
```python
# Create a grayscale thumbnail
params = {
    'width': 400,
    'height': 400,
    'grayscale': 'true',
    'format': 'jpeg'
}

response = requests.post(
    f'{BASE_URL}/api/files/{file_id}/transform',
    headers={'X-API-Key': api_key},
    json=params
)

print(response.json())
```

---

## 2. Usage Quotas

Manage storage and file limits per API key to prevent abuse and control resource usage.

### Features

- Storage quota (bytes)
- File count quota
- Automatic quota checking before uploads
- Real-time usage tracking
- Quota enforcement on upload
- Detailed quota information in API responses

### Default Quotas

When creating an API key without specifying quotas:
- **Max Storage**: 1 GB (1,073,741,824 bytes)
- **Max Files**: 1000 files

### API Endpoints

#### Create API Key with Custom Quotas
```http
POST /api/keys/create
Content-Type: application/json

{
  "projectName": "My Project",
  "maxStorage": 5368709120,
  "maxFiles": 5000
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/keys/create \
  -H "Content-Type: application/json" \
  -d '{
    "projectName": "Premium Project",
    "maxStorage": 10737418240,
    "maxFiles": 10000
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "apiKey": "ck_abc123...",
    "projectName": "Premium Project",
    "maxStorage": 10737418240,
    "maxFiles": 10000,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "message": "API key created successfully..."
  }
}
```

#### Get Quota Statistics
```http
GET /api/keys/stats
X-API-Key: your_api_key_here
```

**Response includes detailed quota information:**
```json
{
  "success": true,
  "data": {
    "projectName": "My Project",
    "quotas": {
      "maxStorage": 1073741824,
      "maxFiles": 1000,
      "currentStorage": 524288000,
      "currentFiles": 150,
      "storageUsagePercent": 49,
      "filesUsagePercent": 15,
      "storageRemaining": 549453824,
      "filesRemaining": 850,
      "maxStorageFormatted": "1 GB",
      "currentStorageFormatted": "500 MB",
      "storageRemainingFormatted": "524 MB"
    }
  }
}
```

#### Update Quotas
```http
PATCH /api/keys/quotas
Content-Type: application/json

{
  "apiKey": "ck_abc123...",
  "maxStorage": 2147483648,
  "maxFiles": 2000
}
```

### Quota Enforcement

When uploading files, the system automatically:
1. Checks if upload would exceed storage quota
2. Checks if upload would exceed file count quota
3. Rejects upload with `403 Forbidden` if quota exceeded
4. Increments usage counters after successful upload
5. Decrements usage counters when files are deleted

**Example Quota Exceeded Response:**
```json
{
  "success": false,
  "error": "Quota exceeded",
  "details": "Storage quota exceeded. Limit: 1073741824 bytes, Current: 1100000000 bytes"
}
```

---

## 3. Admin Dashboard

A beautiful, responsive web-based admin dashboard for managing your Claudinary instance.

### Features

- User authentication
- Real-time statistics
- API key management
- Recent files monitoring
- Create new API keys with custom quotas
- Revoke API keys
- Visual quota indicators
- Copy API keys to clipboard

### Access

Navigate to: `http://localhost:3000/admin/index.html`

### Setup

1. **Create an admin user:**
```bash
npm run create-admin
```

This creates a default admin user:
- Username: `admin`
- Password: `admin123`

To use custom credentials, set environment variables:
```bash
ADMIN_USERNAME=myadmin ADMIN_PASSWORD=securepass123 npm run create-admin
```

2. **Access the dashboard:**
Open your browser and go to `http://localhost:3000/admin/index.html`

3. **Login with your credentials**

### Dashboard Sections

#### Statistics Cards
- Total API Keys
- Total Files
- Total Storage Used
- Active API Keys

#### API Keys Management
- View all API keys
- See usage statistics per key
- Visual quota progress bars
- Create new API keys
- Revoke existing keys
- Copy API keys to clipboard

#### Recent Files
- View recently uploaded files
- See file details (name, project, type, size)
- Direct file access links

### Admin API Endpoints

#### Login
```http
POST /api/admin/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

#### Get Dashboard Statistics
```http
GET /api/admin/stats
Authorization: Bearer <token>
```

#### Get All API Keys
```http
GET /api/admin/api-keys
Authorization: Bearer <token>
```

#### Get Recent Files
```http
GET /api/admin/recent-files?limit=20
Authorization: Bearer <token>
```

### Security Notes

- Admin tokens expire after 24 hours
- Tokens are stored in browser localStorage
- In production, implement proper session management
- Change default admin password immediately
- Consider adding 2FA for production use
- Use HTTPS in production

---

## Database Schema Changes

### API Keys Table Updates
```sql
ALTER TABLE api_keys ADD COLUMN max_storage BIGINT DEFAULT 1073741824;
ALTER TABLE api_keys ADD COLUMN max_files INTEGER DEFAULT 1000;
ALTER TABLE api_keys ADD COLUMN current_storage BIGINT DEFAULT 0;
ALTER TABLE api_keys ADD COLUMN current_files INTEGER DEFAULT 0;
```

### New Tables

#### Admin Users
```sql
CREATE TABLE admin_users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP
);
```

#### Image Transformations
```sql
CREATE TABLE image_transformations (
  id SERIAL PRIMARY KEY,
  file_id VARCHAR(255) REFERENCES files(file_id) ON DELETE CASCADE,
  transformation_params JSONB NOT NULL,
  transformed_path TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## Configuration Updates

### Environment Variables

Add these to your `.env` file:

```env
# Admin Dashboard
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change_this_password

# Quotas (optional, defaults shown)
DEFAULT_MAX_STORAGE=1073741824
DEFAULT_MAX_FILES=1000
```

---

## Migration from 1.0 to 2.0

If you have an existing Claudinary 1.0 installation:

1. **Backup your database:**
```bash
pg_dump claudinary > claudinary_backup.sql
```

2. **Run database migration:**
```bash
npm run init-db
```

This will add new tables and columns without affecting existing data.

3. **Create admin user:**
```bash
npm run create-admin
```

4. **Install new dependencies:**
```bash
npm install
```

5. **Restart server:**
```bash
npm start
```

---

## Performance Considerations

### Image Transformations
- Transformed images are cached in `uploads/transformed/`
- Consider implementing CDN for transformed images
- Large transformations may take time; consider queue system for production

### Quotas
- Quota checks add minimal overhead (single database query)
- Current usage is updated in real-time
- Consider periodic quota audits for accuracy

### Admin Dashboard
- Admin tokens are stored in memory (consider Redis for production)
- Dashboard makes API calls on load; implement caching for large datasets
- Pagination recommended for files/keys list in production

---

## Examples

### Complete Workflow Example

```javascript
// 1. Create API key with custom quotas
const createKeyResponse = await fetch('http://localhost:3000/api/keys/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    projectName: 'Image Gallery',
    maxStorage: 5 * 1024 * 1024 * 1024, // 5GB
    maxFiles: 5000
  })
});

const { data: keyData } = await createKeyResponse.json();
const apiKey = keyData.apiKey;

// 2. Upload an image
const formData = new FormData();
formData.append('file', imageFile);

const uploadResponse = await fetch('http://localhost:3000/api/files/upload', {
  method: 'POST',
  headers: { 'X-API-Key': apiKey },
  body: formData
});

const { data: fileData } = await uploadResponse.json();

// 3. Transform image for thumbnail
const thumbResponse = await fetch(
  `http://localhost:3000/api/files/${fileData.fileId}/transform`,
  {
    method: 'POST',
    headers: {
      'X-API-Key': apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      width: 300,
      height: 300,
      fit: 'cover',
      format: 'webp',
      quality: 80
    })
  }
);

const { data: thumbData } = await thumbResponse.json();

// 4. Check quota usage
const statsResponse = await fetch('http://localhost:3000/api/keys/stats', {
  headers: { 'X-API-Key': apiKey }
});

const { data: stats } = await statsResponse.json();
console.log('Storage used:', stats.quotas.storageUsagePercent + '%');
console.log('Files used:', stats.quotas.filesUsagePercent + '%');
```

---

## Troubleshooting

### Image Transformation Issues

**Error: "Image processing failed"**
- Ensure Sharp is properly installed: `npm install sharp`
- Check if file is a valid image format
- Verify file is not corrupted

**Transformed images not appearing**
- Check `uploads/transformed/` directory exists and is writable
- Verify disk space available

### Quota Issues

**Uploads failing with quota error despite having space**
- Run: `SELECT current_storage, max_storage FROM api_keys WHERE api_key = 'your_key';`
- Quotas may need manual recalculation
- Check for orphaned file records

**Quota not updating**
- Ensure database triggers are working
- Check for transaction rollbacks
- Verify ApiKey model methods are being called

### Admin Dashboard Issues

**Can't login**
- Verify admin user exists: `SELECT * FROM admin_users;`
- Run `npm run create-admin` to recreate
- Check browser console for errors

**Dashboard not loading**
- Ensure server is serving static files
- Check browser console for 404 errors
- Verify `/public/admin/` directory exists

---

## Future Enhancements

Potential features for future versions:
- Real-time image transformation via URL parameters
- Video transcoding support
- Automatic image optimization on upload
- Quota alerts and notifications
- Multi-tenant support
- Advanced analytics dashboard
- File versioning
- Bulk operations API
- Webhook notifications
- Rate limiting per API key
- CDN integration
- S3-compatible API

---

## Support

For issues, questions, or feature requests, please open an issue on the repository.
