# Quick Reference - Authentication Setup

## Development Setup

```bash
# Start the server
npm run dev

# Visit http://localhost:3006
# You'll see the Initial Setup page (not login)
# Create your admin account with your chosen credentials
# Then log in with those credentials
```

## Production Setup

```bash
# Deploy your application to any hosting (GoDaddy, cPanel, etc.)
# No environment variables needed!

# Visit your production URL
# You'll see the Initial Setup page on first visit
# Create your admin account with a strong password
# Then log in
```

## No Credentials to Remember!

- ✅ No hardcoded passwords
- ✅ No environment variables required
- ✅ You choose your own username/password during setup
- ✅ Works on any hosting platform

## Password Requirements

- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- At least 1 special character (!@#$%^&*(),.?":{}|<>)
- No common patterns (password, 123456, admin, etc.)

## Available Scripts

| Script | Purpose | Environment |
|--------|---------|-------------|
| `npm run create-admin <password>` | Create admin if not exists | Development |
| `npm run reset-admin <password>` | Create or reset admin password | Development |
| `npm run setup-prod-admin` | Create admin using env vars | Production |
| `npm run reset-prod-admin` | Reset admin using env vars | Production |

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ADMIN_USERNAME` | No | `admin` | Admin username |
| `ADMIN_PASSWORD` | Yes (prod) | - | Admin password |
| `MONGO_URI` | Yes | - | MongoDB connection string |
| `JWT_SECRET` | Yes | - | JWT signing secret |

## Key Files

- `AUTHENTICATION_SETUP.md` - Complete authentication guide
- `DEPLOYMENT_GUIDE.md` - Production deployment instructions
- `server/middleware/rateLimiter.ts` - Rate limiting configuration
- `server/controllers/userManagementController.ts` - User management logic
- `src/components/UserManagementPage.tsx` - User management UI

## Rate Limits

- **Login:** 5 attempts per 15 minutes per IP
- **General API:** 100 requests per 15 minutes
- **User Management:** 10 operations per hour

## Emergency Recovery

If locked out:

```bash
# Reset password via script
export ADMIN_PASSWORD=NewSecureP@ss123!
npm run reset-prod-admin
```

## Need Help?

- For detailed setup: See `AUTHENTICATION_SETUP.md`
- For production deployment: See `DEPLOYMENT_GUIDE.md`
- For API reference: See `AUTHENTICATION_SETUP.md` API section
