# Production Deployment Guide - Initial Admin Setup

## The Problem

Since we removed the default password seeder for security, there's no automatic admin user in production. You need to create the first admin user manually after deployment.

## The Solution

Use environment variables to securely create the initial admin user during deployment.

## Quick Start

### Option 1: After Deployment (Recommended)

After deploying your application:

1. **SSH into your server** or access your deployment environment
2. **Set the environment variables:**
   ```bash
   export ADMIN_USERNAME=admin
   export ADMIN_PASSWORD=YourSecureP@ss123!
   ```
3. **Run the setup script:**
   ```bash
   npm run setup-prod-admin
   ```
4. **Log in** at your production URL with the credentials you set

### Option 2: During Deployment (CI/CD)

Add the admin setup step to your deployment pipeline:

```yaml
# Example for GitHub Actions
- name: Setup Production Admin
  run: |
    export ADMIN_USERNAME=${{ secrets.ADMIN_USERNAME }}
    export ADMIN_PASSWORD=${{ secrets.ADMIN_PASSWORD }}
    npm run setup-prod-admin
```

### Option 3: One-Time Setup Endpoint (Alternative)

If you prefer a web-based setup, you can create a special endpoint that's only available when no users exist. (Not recommended for high-security environments)

## Platform-Specific Instructions

### Vercel

1. **Add environment variables in Vercel dashboard:**
   - `ADMIN_USERNAME` = `admin`
   - `ADMIN_PASSWORD` = Your strong password
   - `MONGO_URI` = Your MongoDB connection string

2. **Run the setup script via Vercel CLI:**
   ```bash
   vercel env pull .env.local
   npm run setup-prod-admin
   vercel env push .env.local
   ```

3. **Or use Vercel Post-Deployment Hook:**
   Add to your `vercel.json`:
   ```json
   {
     "builds": [
       {
         "src": "package.json",
         "use": "@vercel/node"
       }
     ],
     "postbuild": "npm run setup-prod-admin"
   }
   ```

### Docker

1. **Add to your Dockerfile:**
   ```dockerfile
   # After building and starting the app
   RUN npm run setup-prod-admin
   ```

2. **Or use docker-compose with environment variables:**
   ```yaml
   version: '3.8'
   services:
     app:
       build: .
       environment:
         - ADMIN_USERNAME=admin
         - ADMIN_PASSWORD=${ADMIN_PASSWORD}
         - MONGO_URI=${MONGO_URI}
       command: >
         sh -c "npm run setup-prod-admin && npm start"
   ```

3. **Run:**
   ```bash
   docker-compose up -d
   ```

### AWS EC2 / DigitalOcean / VPS

1. **SSH into your server:**
   ```bash
   ssh user@your-server.com
   ```

2. **Navigate to your app directory:**
   ```bash
   cd /var/www/lead-dashboard
   ```

3. **Set environment variables:**
   ```bash
   export ADMIN_USERNAME=admin
   export ADMIN_PASSWORD=YourSecureP@ss123!
   export MONGO_URI=mongodb://your-connection-string
   ```

4. **Run the setup script:**
   ```bash
   npm run setup-prod-admin
   ```

5. **Start your application:**
   ```bash
   npm start
   # or
   pm2 start server.js
   ```

### Heroku

1. **Set environment variables via Heroku CLI:**
   ```bash
   heroku config:set ADMIN_USERNAME=admin
   heroku config:set ADMIN_PASSWORD=YourSecureP@ss123!
   heroku config:set MONGO_URI=mongodb://your-connection-string
   ```

2. **Run the setup script in a one-off dyno:**
   ```bash
   heroku run npm run setup-prod-admin
   ```

3. **Your app is now ready to use!**

## Security Best Practices

### 1. Store Passwords Securely

❌ **NEVER:**
- Commit passwords to git
- Hardcode passwords in code
- Share passwords in chat/email
- Use weak passwords

✅ **ALWAYS:**
- Use environment variables
- Use secret management services (AWS Secrets Manager, HashiCorp Vault, etc.)
- Use strong, unique passwords
- Rotate passwords regularly

### 2. Use CI/CD Secrets

Store your admin credentials in your CI/CD platform's secret manager:

**GitHub Actions:**
```yaml
- name: Setup Admin
  env:
    ADMIN_USERNAME: ${{ secrets.ADMIN_USERNAME }}
    ADMIN_PASSWORD: ${{ secrets.ADMIN_PASSWORD }}
  run: npm run setup-prod-admin
```

**GitLab CI:**
```yaml
setup_admin:
  script:
    - export ADMIN_USERNAME=$ADMIN_USERNAME
    - export ADMIN_PASSWORD=$ADMIN_PASSWORD
    - npm run setup-prod-admin
```

**CircleCI:**
```yaml
- run:
    name: Setup Admin
    command: |
      export ADMIN_USERNAME=${ADMIN_USERNAME}
      export ADMIN_PASSWORD=${ADMIN_PASSWORD}
      npm run setup-prod-admin
```

### 3. Multiple Admin Users

After the first login, immediately create additional admin users through the UI:

1. Log in with the initial admin account
2. Go to "User Management" in the sidebar
3. Click "Add User"
4. Create additional admin accounts
5. This provides redundancy and avoids single point of failure

### 4. Password Rotation

Schedule regular password rotations:

```bash
# Every 90 days, run:
export ADMIN_PASSWORD=NewSecureP@ss456!
npm run reset-prod-admin
```

Or automate with a cron job:
```cron
0 0 1 */3 * cd /var/www/lead-dashboard && export ADMIN_PASSWORD=$(openssl rand -base64 32) && npm run reset-prod-admin
```

## Emergency Recovery

If you lose access to your admin account:

### Option 1: Reset via Script
```bash
export ADMIN_USERNAME=admin
export ADMIN_PASSWORD=NewSecureP@ss123!
npm run reset-prod-admin
```

### Option 2: Direct Database Access
```bash
# Connect to MongoDB
mongosh "mongodb://your-connection-string"

# Switch to database
use boscore

# Find admin user
db.admin_users.find({username: "admin"})

# Reset password (hash it first)
# Use bcrypt to hash: https://bcrypt-generator.com/
db.admin_users.updateOne(
  {username: "admin"},
  {$set: {passwordHash: "your-bcrypt-hash"}}
)
```

## Verification

After setup, verify your admin user:

```bash
# Run this script to verify
node -e "
import('dotenv/config');
import mongoose from 'mongoose';
mongoose.connect(process.env.MONGO_URI).then(async () => {
  const db = mongoose.connection.useDb('boscore');
  const admin = await db.collection('admin_users').findOne({username: 'admin'});
  console.log('Admin user exists:', !!admin);
  console.log('Username:', admin?.username);
  console.log('Created:', admin?.createdAt);
  process.exit(0);
});
"
```

## Troubleshooting

### "Admin user already exists"
This is normal! The script is idempotent. If the user exists, it won't recreate it.

### "ADMIN_PASSWORD environment variable is required"
You need to set the password before running the script:
```bash
export ADMIN_PASSWORD=YourSecureP@ss123!
npm run setup-prod-admin
```

### "Password does not meet security requirements"
Your password must be:
- At least 8 characters
- Contains uppercase letter
- Contains lowercase letter
- Contains number
- Contains special character

### MongoDB connection failed
Ensure your `MONGO_URI` is set correctly and your database is accessible:
```bash
export MONGO_URI=mongodb://user:pass@host:port/database
npm run setup-prod-admin
```

## CI/CD Examples

### GitHub Actions Complete Example

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Build application
        run: npm run build
        
      - name: Deploy to server
        run: |
          # Your deployment commands here
          scp -r dist user@server:/var/www/lead-dashboard
          
      - name: Setup Admin User
        env:
          ADMIN_USERNAME: ${{ secrets.ADMIN_USERNAME }}
          ADMIN_PASSWORD: ${{ secrets.ADMIN_PASSWORD }}
          MONGO_URI: ${{ secrets.MONGO_URI }}
        run: |
          ssh user@server 'cd /var/www/lead-dashboard && npm run setup-prod-admin'
          
      - name: Restart application
        run: ssh user@server 'pm2 restart lead-dashboard'
```

### Docker Compose Complete Example

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3006:3006"
    environment:
      - NODE_ENV=production
      - MONGO_URI=${MONGO_URI}
      - ADMIN_USERNAME=${ADMIN_USERNAME}
      - ADMIN_PASSWORD=${ADMIN_PASSWORD}
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - mongo
    command: >
      sh -c "npm run setup-prod-admin && npm start"
      
  mongo:
    image: mongo:6
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db
    environment:
      - MONGO_INITDB_ROOT_USERNAME=${MONGO_USER}
      - MONGO_INITDB_ROOT_PASSWORD=${MONGO_PASSWORD}

volumes:
  mongo-data:
```

Run with:
```bash
# Create .env file
echo "MONGO_URI=mongodb://localhost:27017" > .env
echo "ADMIN_USERNAME=admin" >> .env
echo "ADMIN_PASSWORD=YourSecureP@ss123!" >> .env
echo "JWT_SECRET=your-secret-key" >> .env

# Deploy
docker-compose up -d
```

## Summary

1. **Set environment variables** for `ADMIN_USERNAME` and `ADMIN_PASSWORD`
2. **Run `npm run setup-prod-admin`** after deployment
3. **Log in** with those credentials
4. **Create additional users** through the UI for redundancy
5. **Rotate passwords regularly** using `npm run reset-prod-admin`

That's it! Your production authentication is now secure and ready to use.
