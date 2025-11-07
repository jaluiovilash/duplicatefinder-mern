# Duplicate Finder Dashboard - Setup Guide

## Project Structure

```
/
├── frontend/                # Frontend files (current src/ folder)
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/          # Page components
│   │   ├── config/         # API configuration
│   │   └── utils/          # Utility functions
│   ├── public/
│   └── package.json
├── backend/                # Backend API
│   ├── models/            # Mongoose models
│   │   ├── User.js
│   │   ├── File.js
│   │   ├── Record.js
│   │   └── ProcessingStats.js
│   ├── controllers/       # Request handlers
│   ├── routes/           # API routes
│   ├── middleware/       # Auth & other middleware
│   ├── config/          # Database config
│   └── package.json
├── setup.md             # This file
└── README.md           # Project overview
```

## Prerequisites

- **Node.js** v18 or higher
- **MongoDB** (local or MongoDB Atlas)
- **npm** or **yarn**

## Step 1: Clone and Install

```bash
# Clone repository
git clone <your-repo-url>
cd duplicate-finder-dashboard

   ```bash
   cd backend
   npm install
   ```

2. **Configure Backend Environment**
   - Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   
   - Edit `.env` and update the following:
   ```env
   # MongoDB Atlas connection string (from step 5 of MongoDB Atlas Setup)
   MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/duplicate-finder?retryWrites=true&w=majority
   
   # Generate a secure JWT secret (use a random string)
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   
   # Google Client ID (from step 4 of Google OAuth Setup)
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   
   # Server configuration
   PORT=5000
   FRONTEND_URL=http://localhost:5173
   ```

## Frontend Setup

1. **Navigate to Frontend Directory**
   ```bash
   cd ..  # If you're in backend folder
   ```

2. **Install Frontend Dependencies**
   ```bash
   npm install
   ```

3. **Configure Frontend Environment**
   - Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   
   - Edit `.env` and update:
   ```env
   # Same Google Client ID as backend
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   
   # Backend API URL
   VITE_API_URL=http://localhost:5000
   ```

## Running the Application

1. **Start Backend Server**
   ```bash
   cd backend
   npm start
   ```
   
   You should see:
   ```
   ✅ MongoDB connected successfully
   🚀 Server running on port 5000
   ```

2. **Start Frontend Development Server**
   
   Open a new terminal:
   ```bash
   npm run dev
   ```
   
   The application will be available at `http://localhost:5173`

## First Time Setup

1. **Create an Account**
   - Navigate to `http://localhost:5173/auth`
   - Click "Don't have an account? Sign up"
   - Enter details with `@paruluniversity.ac.in` email
   - Click "Create Account"
   - You'll be redirected to login page

2. **Login**
   - Enter your credentials OR
   - Click "Sign in with Google" (must use @paruluniversity.ac.in email)

3. **Upload a CSV File**
   - Prepare a CSV file with columns: name, altName, dob, applicationId, phone1, phone2, email, aadhar
   - Use the upload button to process the file
   - View results on Home page and Mark Duplication page

## Testing
```

## Step 2: MongoDB Setup (Choose One Option)

### Option A: MongoDB Atlas (Recommended - Cloud Hosted)

1. **Create MongoDB Atlas Account**
   - Go to https://www.mongodb.com/cloud/atlas
   - Sign up for free account
   - Create a new cluster (M0 free tier - 512MB storage)

2. **Get Connection String**
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Select Node.js driver version 4.1+
   - Copy connection string:
     ```
     mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/duplicate-finder?retryWrites=true&w=majority
     ```

3. **Configure Network Access**
   - Go to "Network Access" in Atlas
   - Click "Add IP Address"
   - Option 1: Add your current IP
   - Option 2: Allow from anywhere (0.0.0.0/0) - easier for development

4. **Update Backend Configuration**
   - Add connection string to `backend/.env`:
     ```
     MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/duplicate-finder?retryWrites=true&w=majority
     ```
   - Replace `<username>` and `<password>` with your Atlas credentials

📖 **See `MONGODB_ATLAS_MIGRATION.md` for detailed migration guide**

### Option B: Local MongoDB

1. **Install MongoDB Community Edition**
   - Download from https://www.mongodb.com/try/download/community

2. **Start MongoDB Service**
   ```bash
   # macOS
   brew services start mongodb-community
   
   # Linux
   sudo systemctl start mongod
   
   # Windows
   net start MongoDB
   ```

3. **Update Backend Configuration**
   ```
   MONGODB_URI=mongodb://localhost:27017/duplicate-finder
   ```

## Step 3: Environment Configuration

### Backend Environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
# MongoDB - use your connection string
MONGODB_URI=mongodb://localhost:27017/duplicate-finder

# Server
PORT=5000

# JWT Secret - CHANGE THIS in production!
JWT_SECRET=your-random-secret-key-min-32-characters-long

# Google OAuth (optional for now)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# API Config
PAGE_SIZE=200
FILE_STORE_LIMIT=10
```

### Frontend Environment

```bash
cd ..
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_URL=http://localhost:5000
```

## Step 4: Create Uploads Folder

```bash
cd backend
mkdir uploads
```

## Step 5: Start Development Servers

### Option A: Two Terminals

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

### Option B: Single Command (after installing concurrently)

```bash
# Install concurrently (one time)
npm install -D concurrently

# Add to root package.json scripts:
# "dev": "concurrently \"cd backend && npm start\" \"npm run dev\""

# Then run:
npm run dev
```

## Step 6: Access Application

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000
- **Health Check:** http://localhost:5000/health

## Step 7: First Time Setup

1. **Create Account:**
   - Navigate to http://localhost:5173/auth
   - Click "Sign Up"
   - Use a `@paruluniversity.ac.in` email
   - Password must be at least 6 characters
   - After signup, you'll be redirected to login

2. **Login:**
   - Enter your credentials
   - You'll be redirected to the dashboard

3. **Process Your First File:**
   - Go to "Find Duplicates" tab
   - Upload a CSV file with student data
   - File will be processed and stats saved to MongoDB
   - Download the annotated CSV with duplicate markings

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Home Dashboard
- `GET /api/home/summary` - Get dashboard summary with user metrics

### Files Management
- `GET /api/files` - Get all processed files (limit 10)
- `GET /api/files/:fileId/records?page=1&limit=200` - Get records with pagination
- `POST /api/files/:fileId/records/save` - Save record updates
- `POST /api/files/:fileId/export` - Export file (stub)

### Statistics
- `GET /api/stats` - Get processing statistics
- `GET /api/stats/insights` - Get aggregated insights

### File Upload
- `POST /upload` - Upload and process CSV file

## Database Models

### User Model
```javascript
{
  email: String,
  password: String,
  name: String,
  googleId: String (optional),
  role: String (admin/user),
  // Metrics (all default to 0)
  totalFilesProcessed: Number,
  totalRecords: Number,
  cleanRecords: Number,
  duplicatesFound: Number,
  overallProcessed: Number
}
```

### File Model
```javascript
{
  filename: String,
  uploadedBy: ObjectId (User),
  processedAt: Date,
  recordCount: Number,
  duplicatesFound: Number,
  cleanRecords: Number,
  meta: Object,
  recordsSavedToDB: Boolean
}
```

### Record Model
```javascript
{
  name: String,
  altName: String,
  dob: Date,
  applicationId: String,
  phone1: String,
  phone2: String,
  email: String,
  aadhar: String,
  processedFile: ObjectId (File),
  potentialDuplicate: Boolean,
  duplicateGroupId: String,
  duplicateConditions: String,
  notes: String,
  rawData: Object
}
```

### ProcessingStats Model
```javascript
{
  fileName: String,
  totalRecords: Number,
  duplicatesFound: Number,
  cleanRecords: Number,
  duplicatePatterns: [{type, count}],
  processingDate: Date,
  year: Number,
  month: Number,
  userId: ObjectId (User)
}
```

## Google OAuth Setup (Future Implementation)

### Step 1: Google Cloud Console
1. Go to https://console.cloud.google.com
2. Create a new project or select existing
3. Enable Google+ API

### Step 2: Create OAuth Credentials
1. Navigate to "Credentials"
2. Create OAuth 2.0 Client ID
3. Application type: Web application
4. Authorized JavaScript origins: `http://localhost:5173`
5. Authorized redirect URIs: `http://localhost:5000/api/auth/google/callback`

### Step 3: Configure Environment
Add to `backend/.env`:
```env
GOOGLE_CLIENT_ID=your-client-id-here.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret-here
```

### Step 4: Install Dependencies
```bash
cd backend
npm install passport passport-google-oauth20
```

## Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:** Ensure MongoDB is running. Check with:
```bash
# macOS/Linux
ps aux | grep mongo

# Windows
tasklist | findstr mongo
```

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution:** Change PORT in backend/.env or kill process using port:
```bash
# macOS/Linux
lsof -ti:5000 | xargs kill -9

# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### CORS Error
```
Access to fetch blocked by CORS policy
```
**Solution:** Ensure backend CORS is configured and both servers are running.

### Authentication Errors
**Invalid Email:**
- Must use `@paruluniversity.ac.in` email domain

**Token Expired:**
- Tokens expire after 30 days
- Clear localStorage and login again

### File Upload Errors
**No file uploaded:**
- Ensure file input has `name="file"`
- File size must be reasonable (<50MB)

**CSV Parse Error:**
- File must be valid CSV format
- Check for encoding issues (use UTF-8)

### Frontend Not Connecting to Backend
1. Check VITE_API_URL in `.env`
2. Ensure backend is running on port 5000
3. Check browser console for errors
4. Verify token is stored in localStorage

## Development Tips

### Viewing MongoDB Data
```bash
# Open MongoDB shell
mongosh

# Use database
use duplicate-finder

# View collections
show collections

# Query users
db.users.find().pretty()

# Query files
db.files.find().pretty()

# Query records
db.records.find().limit(5).pretty()
```

### Testing API Endpoints
```bash
# Health check
curl http://localhost:5000/health

# Register user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@paruluniversity.ac.in","password":"test123"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@paruluniversity.ac.in","password":"test123"}'
```

### Debugging
- Backend logs are in terminal running `npm start`
- Frontend logs in browser console (F12)
- MongoDB logs in mongod process

## Production Deployment

### Backend (Railway/Render/DigitalOcean)
1. Set environment variables
2. Use MongoDB Atlas for database
3. Change JWT_SECRET to strong random string
4. Update CORS origins to production frontend URL

### Frontend (Vercel/Netlify)
1. Build: `npm run build`
2. Set VITE_API_URL to production backend URL
3. Deploy `dist` folder

## Support

For issues:
1. Check this setup guide
2. Review console logs (backend terminal + browser)
3. Verify .env configuration
4. Ensure MongoDB is running
5. Check port availability

## Phase 1 Completion Checklist

- ✅ Folder structure documented
- ✅ setup.md created with step-by-step instructions
- ✅ .env.example files updated
- ✅ User model with zero-default metrics
- ✅ File, Record models created
- ✅ Home summary API implemented
- ✅ Files list API implemented
- ✅ Records pagination API implemented
- ✅ Record save API implemented
- ✅ Export stub implemented
- ✅ Google OAuth scaffold added
- ✅ New user defaults to zero values
- ✅ Frontend API endpoints documented

## Next Steps (Future Phases)

**Phase 2:** Implement actual record saving during CSV processing
**Phase 3:** Implement PDF/XLSX export functionality
**Phase 4:** Complete Google OAuth integration
**Phase 5:** Add Mark Duplication UI
**Phase 6:** Advanced analytics and reporting
