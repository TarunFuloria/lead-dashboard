# Secure Authentication System - Setup Guide

## Overview

The authentication system has been completely overhauled to provide enterprise-grade security with the following features:

- ✅ **One-time setup page** - Initial setup through UI (no hardcoded credentials, no env vars needed)
- ✅ **Rate limiting** - 5 login attempts per 15 minutes per IP
- ✅ **Secure password policies** - Enforced complexity requirements
- ✅ **User management UI** - Full CRUD for admin users
- ✅ **Login attempt logging** - All attempts are logged for monitoring
- ✅ **Account lockout** - Automatic IP-based lockout after failed attempts
- ✅ **Bcrypt hashing** - 10-round salted password hashing

## Initial Setup

On first deployment, when no admin users exist, you'll see an **Initial Setup** page instead of the login page. This allows you to create your first admin account without any hardcoded credentials or environment variables.

### For Development

#### Step 1: Start the Development Server

```bash
npm run dev
```

#### Step 2: Complete Initial Setup

1. Navigate to `http://localhost:3006`
2. You'll see the **Initial Setup** page (not the login page)
3. Enter your desired username and password
4. The password must meet security requirements:
   - At least 8 characters
   - Contains uppercase letter
   - Contains lowercase letter
   - Contains number
   - Contains special character
5. Click "Create Admin Account"
6. You'll be redirected to the login page

#### Step 3: Log In

Log in with the credentials you just created.

### For Production (GoDaddy, Shared Hosting, etc.)

#### Step 1: Deploy Your Application

Deploy your code to your hosting provider (GoDaddy, cPanel, etc.). No special configuration needed!

#### Step 2: Complete Initial Setup

1. Visit your production URL
2. You'll see the **Initial Setup** page
3. Create your admin account with a strong password
4. You'll be redirected to login

#### Step 3: Secure Your Account

1. Log in with your newly created credentials
2. Optionally, create additional admin users via "User Management"
3. Your system is now secure!

## How It Works

1. **First Visit:** System checks if any admin users exist
2. **No Users:** Shows Initial Setup page to create first admin
3. **User Created:** Redirects to login page
4. **Subsequent Visits:** Shows normal login page (setup page never appears again)

This approach:
- ✅ No hardcoded credentials
- ✅ No environment variables needed
- ✅ Works on any hosting platform
- ✅ Secure by default
- ✅ User chooses their own credentials

## Password Security Requirements

All passwords must meet the following criteria:

- **Minimum length:** 8 characters
- **Maximum length:** 128 characters
- **Must contain:** At least one lowercase letter
- **Must contain:** At least one uppercase letter
- **Must contain:** At least one number
- **Must contain:** At least one special character (!@#$%^&*(),.?":{}|<>)
- **Blocked patterns:** Common passwords like "password", "123456", "admin", etc.

## Rate Limiting

### Login Rate Limiting
- **Limit:** 5 attempts per 15 minutes per IP address
- **Lockout:** After 5 failed attempts, the IP is locked for 15 minutes
- **Reset:** Successful login resets the attempt counter

### API Rate Limiting
- **General API:** 100 requests per 15 minutes
- **User Management:** 10 operations per hour (create/update/delete users)

## User Management

### Accessing User Management

1. Log in as an admin user
2. Click on "User Management" in the sidebar
3. You can now:
   - **Add new users** - Click "Add User" button
   - **Change passwords** - Click the key icon next to a user
   - **Delete users** - Click the trash icon (cannot delete yourself)

### Available User Management Endpoints

- `GET /api/users` - List all admin users
- `POST /api/users` - Create a new admin user
- `PUT /api/users/:id` - Update user password
- `DELETE /api/users/:id` - Delete a user
- `GET /api/users/password-policy` - Get password requirements

## Security Features

### 1. Login Attempt Tracking
Every login attempt (successful or failed) is logged to the console with:
- Username
- IP address
- Timestamp
- Result (success/failure)

### 2. Automatic Lockout
After 5 failed login attempts from the same IP:
- The IP is temporarily blocked
- User sees a message with remaining lockout time
- Attempts are reset after 15 minutes or on successful login

### 3. Password Hashing
- Uses bcrypt with 10 salt rounds
- Passwords are never stored in plain text
- Hash is computed before storage

### 4. Secure Session Management
- JWT tokens valid for 24 hours
- Tokens stored in localStorage
- Automatic token validation on page load
- Logout clears all session data

## Scripts

### Automatic Default Account Creation

The system automatically creates a default admin user on first deployment when no admin users exist. This is handled by the seeder in `server/db.ts`.

**Environment Variables:**
- `DEFAULT_ADMIN_USERNAME` - Default username (default: `admin`)
- `DEFAULT_ADMIN_PASSWORD` - Default password (default: `Admin@2024!`)

**Note:** For production, always set `DEFAULT_ADMIN_PASSWORD` to a strong, unique password!

### Manual Recovery Scripts

These scripts are for emergency recovery if you're locked out:

#### Create Admin User (Emergency)
```bash
npm run create-admin <password>
```
Creates a new admin user if one doesn't exist. Use this only if the automatic seeder failed.

#### Reset Admin Password (Emergency)
```bash
npm run reset-admin <password>
```
Updates the existing admin user's password or creates a new one if it doesn't exist. Use this if you forgot your password.

#### Setup Production Admin (Alternative)
```bash
export DEFAULT_ADMIN_USERNAME=admin
export DEFAULT_ADMIN_PASSWORD=YourSecureP@ss123!
npm run setup-prod-admin
```
Alternative method to create the initial admin user in production using environment variables.

#### Reset Production Admin Password (Alternative)
```bash
export DEFAULT_ADMIN_USERNAME=admin
export DEFAULT_ADMIN_PASSWORD=NewSecureP@ss456!
npm run reset-prod-admin
```
Alternative method to reset an existing admin user's password in production.

**Note:** For detailed production deployment instructions including CI/CD integration, Docker, Vercel, AWS, and more, see [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md).

## Production Deployment Checklist

Before deploying to production:

1. ✅ **Remove/secure MongoDB credentials** - Ensure MONGO_URI is set in environment variables
2. ✅ **Set strong JWT_SECRET** - Update in .env file
3. ✅ **Enable HTTPS** - Use SSL/TLS for all connections
4. ✅ **Review rate limits** - Adjust based on your traffic needs
5. ✅ **Set up monitoring** - Monitor login attempt logs
6. ✅ **Create multiple admin users** - Don't rely on a single account
7. ✅ **Regular password rotations** - Implement password expiration policies
8. ✅ **Backup database** - Regular backups of the admin_users collection

## Troubleshooting

### Locked Out of Account
If you're locked out due to too many failed attempts:
1. Wait 15 minutes for the lockout to expire
2. Or use the reset-admin script to reset your password

### Cannot Create Users
Ensure you're logged in with a valid admin token. Check browser console for errors.

### Password Validation Failing
Ensure your password meets all requirements listed in "Password Security Requirements" above.

## API Reference

### Authentication Endpoints

#### POST /api/auth/login
Login with username and password.

**Request Body:**
```json
{
  "username": "admin",
  "password": "YourPassword123!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Authentication successful",
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "username": "admin"
  }
}
```

#### POST /api/auth/change-password
Change your own password (requires authentication).

**Request Body:**
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewPassword456!"
}
```

#### GET /api/auth/me
Get current user profile (requires authentication).

### User Management Endpoints

All user management endpoints require authentication.

#### GET /api/users
Get all admin users.

#### POST /api/users
Create a new admin user.

**Request Body:**
```json
{
  "username": "newuser",
  "password": "SecurePassword123!"
}
```

#### PUT /api/users/:id
Update a user's password.

**Request Body:**
```json
{
  "password": "NewSecurePassword456!"
}
```

#### DELETE /api/users/:id
Delete a user (cannot delete yourself).

#### GET /api/users/password-policy
Get password security requirements.

## Support

For issues or questions about the authentication system:
1. Check the console logs for detailed error messages
2. Verify MongoDB connection is working
3. Ensure all environment variables are set correctly
4. Review the rate limiting logs if experiencing lockouts
