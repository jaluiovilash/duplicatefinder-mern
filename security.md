# Security Guidelines

This document outlines the security measures implemented in the Duplicate Finder Dashboard and best practices for production deployment.

## Authentication & Authorization

### JWT Token Security
- **Token Storage**: JWT tokens are NOT stored in localStorage. Auth state is managed server-side with httpOnly cookies.
- **Token Expiration**: JWT tokens expire after 30 days by default. Configure `JWT_SECRET` in production.
- **Password Security**: All passwords are hashed using bcrypt with salt rounds of 10 before storage.

### Email Domain Restriction
- Only emails from `@paruluniversity.ac.in` domain are allowed to register.
- This is enforced at both frontend and backend validation layers.

### Password Requirements
- Minimum 8 characters
- Must contain at least one uppercase letter
- Must contain at least one lowercase letter
- Must contain at least one number

## API Security

### Rate Limiting
Rate limiting is implemented to prevent abuse:
- **General API**: 100 requests per 15 minutes per IP
- **Authentication endpoints**: 5 attempts per 15 minutes per IP

### Input Validation
All user inputs are validated and sanitized using `express-validator`:
- Email format validation
- String length limits
- Data type validation
- MongoDB ObjectId validation
- XSS prevention through sanitization

### Security Headers (Helmet)
The following security headers are set automatically:
- `X-DNS-Prefetch-Control`
- `X-Frame-Options`
- `X-Content-Type-Options`
- `Strict-Transport-Security` (HSTS)
- `X-Download-Options`
- `X-Permitted-Cross-Domain-Policies`

### CORS Configuration
CORS is configured to only allow requests from the frontend URL:
- Default: `http://localhost:5173` (development)
- Production: Set via `FRONTEND_URL` environment variable

## Data Security

### MongoDB Security
- Use connection string with authentication in production
- Enable MongoDB Atlas IP whitelist for production databases
- Use separate databases for development and production

### File Storage
- Uploaded CSV files are temporarily stored in `uploads/` directory
- Files are deleted after processing
- File size limits are enforced (10MB default)

### Soft Delete Pattern
- Files and records use soft-delete instead of permanent deletion
- `deleted` flag and `deletedAt` timestamp are set
- Old soft-deleted files can be permanently deleted after 30 days
- Run cleanup script: `node backend/scripts/rotateFiles.js cleanup 30`

## Environment Variables

### Required Secrets
Never commit these to version control:
```env
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/duplicate-finder
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
OUTBOUND_API_KEY=your-partner-api-key
```

### Production Checklist
- [ ] Generate strong random JWT_SECRET (64+ characters)
- [ ] Use MongoDB Atlas with authentication
- [ ] Set FRONTEND_URL to production domain
- [ ] Enable HTTPS/SSL
- [ ] Configure Google OAuth with production redirect URLs
- [ ] Set secure OUTBOUND_URL and OUTBOUND_API_KEY if using partner integration
- [ ] Review and adjust rate limits based on usage
- [ ] Enable MongoDB connection encryption (SSL/TLS)
- [ ] Set up monitoring and logging
- [ ] Configure backup strategy for MongoDB

## Outbound API Security

### HMAC Signing (Future Enhancement)
For enhanced security when sending data to partner APIs:
1. Generate a shared secret key
2. Sign the request payload with HMAC-SHA256
3. Include signature in request header
4. Partner verifies signature before processing

Example implementation:
```javascript
import crypto from 'crypto';

const signature = crypto
  .createHmac('sha256', process.env.OUTBOUND_API_KEY)
  .update(JSON.stringify(payload))
  .digest('hex');

headers['X-Signature'] = signature;
```

### API Key Protection
- API keys are stored in environment variables only
- Never expose API keys in client-side code
- Use different API keys for development and production
- Rotate API keys periodically

## Production Deployment

### Backend Deployment
1. Use a secure hosting platform (Railway, Render, DigitalOcean, AWS)
2. Enable HTTPS/SSL (Let's Encrypt is free)
3. Set all environment variables in hosting platform
4. Enable auto-restart on failure
5. Set up logging and monitoring
6. Configure firewall rules to restrict access

### Frontend Deployment
1. Build production bundle: `npm run build`
2. Deploy to CDN or static hosting (Vercel, Netlify, Cloudflare Pages)
3. Set `VITE_API_URL` to production backend URL
4. Enable HTTPS
5. Configure proper caching headers

### Database Security
1. Use MongoDB Atlas or managed MongoDB service
2. Enable IP whitelist (restrict to backend server IP)
3. Use strong authentication credentials
4. Enable encryption at rest
5. Set up automated backups
6. Monitor for suspicious activity

## Security Monitoring

### Logging
- Authentication attempts (success/failure)
- Failed validation attempts
- Rate limit violations
- File uploads and processing
- Outbound API calls

### Recommended Monitoring Tools
- **Backend**: PM2 with monitoring, Sentry for error tracking
- **Database**: MongoDB Atlas built-in monitoring
- **Infrastructure**: Uptime monitoring (UptimeRobot, Pingdom)

## Incident Response

If a security breach is detected:
1. Immediately rotate all secrets (JWT_SECRET, database credentials, API keys)
2. Audit access logs to identify scope
3. Notify affected users if personal data was compromised
4. Review and update security measures
5. Document the incident and response

## Regular Security Maintenance

### Monthly Tasks
- [ ] Review authentication logs for suspicious activity
- [ ] Check for outdated npm packages: `npm audit`
- [ ] Review user accounts and remove inactive ones
- [ ] Verify backup integrity

### Quarterly Tasks
- [ ] Rotate API keys and secrets
- [ ] Review and update security policies
- [ ] Audit database access patterns
- [ ] Update dependencies to latest secure versions

## Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [MongoDB Security Checklist](https://docs.mongodb.com/manual/administration/security-checklist/)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)

## Contact

For security concerns or to report vulnerabilities, please contact your system administrator or development team lead.
