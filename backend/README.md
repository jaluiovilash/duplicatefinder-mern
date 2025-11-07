# Duplicate Finder Backend

## Modern Backend Architecture

This backend follows a modular structure with clear separation of concerns:

```
backend/
├── models/              # Mongoose schemas
│   ├── User.js         # User model with metrics
│   ├── File.js         # Processed files
│   ├── Record.js       # Individual records
│   └── ProcessingStats.js
├── controllers/        # Business logic
│   ├── authController.js
│   ├── googleAuthController.js
│   ├── uploadController.js
│   ├── statsController.js
│   ├── homeController.js
│   └── fileController.js
├── routes/            # API endpoints
│   ├── auth.js
│   ├── googleAuth.js
│   ├── upload.js
│   ├── stats.js
│   ├── home.js
│   └── files.js
├── middleware/        # Auth & validation
│   └── auth.js
├── config/           # Database config
│   └── db.js
├── uploads/          # Temporary file storage
├── index.js          # Express server
├── package.json
└── .env
```

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup MongoDB

**Option A: Local MongoDB**
- Install MongoDB on your machine
- Start MongoDB service
- Use connection string: `mongodb://localhost:27017/duplicate-finder`

**Option B: MongoDB Atlas (Cloud)**
- Create free account at https://www.mongodb.com/cloud/atlas
- Create a cluster
- Get connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/duplicate-finder`)

### 3. Configure Environment Variables
```bash
cp .env.example .env
```

Edit `.env` and set your MongoDB URI:
```
MONGODB_URI=mongodb://localhost:27017/duplicate-finder
```

### 4. Create Uploads Folder
```bash
mkdir uploads
```

### 5. Start Server
```bash
npm start
```

Server will run on http://localhost:5000

## API Endpoints

### Authentication
**POST /api/auth/register**
- Create new user account
- Requires: `name`, `email` (@paruluniversity.ac.in), `password`
- Returns: JWT token + user data
- User metrics default to 0

**POST /api/auth/login**
- Login with credentials
- Requires: `email`, `password`
- Returns: JWT token + user data

**GET /api/auth/me**
- Get current user info
- Requires: Bearer token
- Returns: User data (no password)

**GET /api/auth/google** (Placeholder)
- Google OAuth login
- Currently returns setup instructions

**GET /api/auth/google/callback** (Placeholder)
- Google OAuth callback
- To be implemented with passport-google-oauth20

### Home Dashboard
**GET /api/home/summary**
- Get complete dashboard summary
- Requires: Bearer token
- Returns:
```json
{
  "user": {
    "name": "John Doe",
    "totalFilesProcessed": 5,
    "totalRecords": 1234,
    "cleanRecords": 1100,
    "duplicatesFound": 134
  },
  "recentFiles": [...],
  "totalStats": {...}
}
```

### File Management
**GET /api/files**
- Get all processed files (limit 10)
- Requires: Bearer token
- Returns: Array of files with stats

**GET /api/files/:fileId/records?page=1&limit=200**
- Get records with pagination
- Requires: Bearer token
- Query params: `page`, `limit`
- Returns: Records + pagination info

**POST /api/files/:fileId/records/save**
- Save record updates from Mark Duplication UI
- Requires: Bearer token
- Body: `{updates: [{recordId, notes, potentialDuplicate, duplicateGroupId}]}`
- Returns: Success message

**POST /api/files/:fileId/export**
- Export file (stub implementation)
- Requires: Bearer token
- Body: `{format: "pdf" | "xlsx"}`
- To be implemented in Phase 3

### File Upload
**POST /upload**
- Upload and process CSV file
- Requires: Bearer token, multipart/form-data
- Downloads processed CSV with duplicate annotations
- Saves stats to MongoDB
- Updates user metrics

### Statistics
**GET /api/stats**
- Get all processing statistics
- Requires: Bearer token
- Returns: Array of stats (last 100)

**GET /api/stats/insights**
- Get aggregated insights
- Requires: Bearer token
- Returns: Health score, patterns, trends

## MongoDB Collections

### User
Stores user accounts with metrics.

**Schema:**
- email: String (unique, @paruluniversity.ac.in)
- password: String (hashed)
- name: String
- googleId: String (optional)
- role: String (admin/user)
- totalFilesProcessed: Number (default 0)
- totalRecords: Number (default 0)
- cleanRecords: Number (default 0)
- duplicatesFound: Number (default 0)
- overallProcessed: Number (default 0)
- createdAt: Date

### File
Stores processed file metadata.

**Schema:**
- filename: String
- uploadedBy: ObjectId (ref: User)
- processedAt: Date
- recordCount: Number
- duplicatesFound: Number
- cleanRecords: Number
- meta: Object
- recordsSavedToDB: Boolean
- createdAt: Date

**Indexes:**
- uploadedBy + processedAt

### Record
Stores individual records from processed files.

**Schema:**
- name: String
- altName: String
- dob: Date
- applicationId: String (indexed)
- phone1: String (indexed)
- phone2: String
- email: String (indexed)
- aadhar: String (indexed)
- processedFile: ObjectId (ref: File, indexed)
- potentialDuplicate: Boolean
- duplicateGroupId: String
- duplicateConditions: String
- notes: String
- rawData: Object
- createdAt: Date
- updatedAt: Date

**Indexes:**
- processedFile + potentialDuplicate
- applicationId + dob
- aadhar + dob
- phone1 + dob

### ProcessingStats
Stores statistics from each file processing operation.

**Schema:**
- fileName: String
- totalRecords: Number
- duplicatesFound: Number
- cleanRecords: Number
- duplicatePatterns: Array of {type, count}
- processingDate: Date
- year: Number
- month: Number
- userId: ObjectId (ref: User)

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running (local) or connection string is correct (Atlas)
- Check firewall settings
- Verify network access in MongoDB Atlas

### File Upload Error
- Ensure `uploads/` folder exists
- Check file permissions
- Verify file is valid CSV format

### CORS Error
- Ensure frontend URL is allowed in CORS settings
- Check that both servers are running
