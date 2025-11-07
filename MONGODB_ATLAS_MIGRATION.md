# MongoDB Atlas Migration Guide

## Overview
This guide will help you migrate from MongoDB Compass (local MongoDB) to MongoDB Atlas (cloud-hosted MongoDB).

## Steps to Migrate

### 1. Create MongoDB Atlas Account
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Sign up for a free account
3. Create a new cluster (free M0 tier is available)

### 2. Get Connection String
1. In Atlas Dashboard, click "Connect" on your cluster
2. Choose "Connect your application"
3. Select "Node.js" driver and version 4.1 or later
4. Copy the connection string - it will look like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/<dbname>?retryWrites=true&w=majority
   ```

### 3. Update Backend Configuration
1. Open `backend/.env` file
2. Replace the `MONGODB_URI` with your Atlas connection string:
   ```
   MONGODB_URI=mongodb+srv://your-username:your-password@cluster0.xxxxx.mongodb.net/duplicate-finder?retryWrites=true&w=majority
   ```
3. Replace `<username>`, `<password>`, and `<dbname>` with your actual values

### 4. Migrate Data (Optional)
If you have existing data in local MongoDB that you want to move to Atlas:

#### Option A: Using MongoDB Compass
1. Open MongoDB Compass
2. Connect to your local MongoDB
3. Select the database you want to export
4. For each collection:
   - Click on the collection
   - Click "Export Data" (CSV or JSON)
   - Save the files
5. Connect Compass to Atlas using your connection string
6. Import the data into Atlas collections

#### Option B: Using mongodump/mongorestore
```bash
# Export from local
mongodump --uri="mongodb://localhost:27017/duplicate-finder" --out=./backup

# Import to Atlas
mongorestore --uri="mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/duplicate-finder" ./backup
```

### 5. Whitelist Your IP Address
1. In Atlas Dashboard, go to "Network Access"
2. Click "Add IP Address"
3. Either:
   - Add your current IP address
   - Or allow access from anywhere (0.0.0.0/0) - less secure but easier for development

### 6. Test Connection
1. Restart your backend server: `cd backend && npm start`
2. You should see: `✅ MongoDB connected successfully`
3. If connection fails, check:
   - Connection string is correct
   - Username and password are correct
   - IP address is whitelisted
   - Database name is specified

### 7. Verify Data
1. Upload a file through your application
2. Check in MongoDB Atlas dashboard:
   - Go to "Collections"
   - Verify that `files`, `records`, `processingstats`, and `users` collections are created
   - Verify data is being stored correctly

## Benefits of MongoDB Atlas
- ✅ **Cloud-hosted**: No need to run local MongoDB
- ✅ **Automatic backups**: Built-in backup and restore
- ✅ **Scalability**: Easy to scale up as your data grows
- ✅ **Security**: Built-in security features
- ✅ **Free tier**: M0 cluster is free forever (512MB storage)
- ✅ **Monitoring**: Built-in performance monitoring

## Important Notes
- The free tier (M0) has a 512MB storage limit
- Connection string contains your password - keep it secure
- Always use environment variables for connection strings
- Don't commit `.env` file to git

## Troubleshooting

### Connection Timeout
- Check if your IP is whitelisted in Network Access
- Verify firewall/VPN isn't blocking the connection

### Authentication Failed
- Double-check username and password in connection string
- Ensure special characters in password are URL-encoded

### Database Not Found
- Make sure database name is specified in connection string
- Database will be created automatically on first write

## Support
- MongoDB Atlas Documentation: https://docs.atlas.mongodb.com/
- MongoDB Connection Strings: https://docs.mongodb.com/manual/reference/connection-string/
