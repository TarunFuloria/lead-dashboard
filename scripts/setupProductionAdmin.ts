import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

/**
 * Production Admin User Setup Script
 * 
 * This script should be run during deployment to create the initial admin user.
 * It reads credentials from environment variables for security.
 * 
 * Environment Variables Required:
 * - MONGO_URI: MongoDB connection string
 * - ADMIN_USERNAME: Desired admin username (default: admin)
 * - ADMIN_PASSWORD: Strong password (REQUIRED)
 * 
 * Usage:
 * node -r dotenv/config -r tsx/cjs/esm scripts/setupProductionAdmin.ts
 * 
 * Or in CI/CD:
 * ADMIN_USERNAME=myuser ADMIN_PASSWORD=MySecureP@ss123 npm run setup-prod-admin
 */

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/?authSource=admin';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function setupProductionAdmin() {
  try {
    console.log('[PROD SETUP] ============================================');
    console.log('[PROD SETUP] Starting production admin user setup...');
    console.log('[PROD SETUP] ============================================');

    // Validate environment variables
    if (!ADMIN_PASSWORD) {
      console.error('[PROD SETUP] ❌ ERROR: ADMIN_PASSWORD environment variable is required');
      console.error('[PROD SETUP] Usage: ADMIN_PASSWORD=YourSecureP@ss123 npm run setup-prod-admin');
      process.exit(1);
    }

    // Validate password strength
    const passwordErrors: string[] = [];
    if (ADMIN_PASSWORD.length < 8) passwordErrors.push('Password must be at least 8 characters');
    if (!/[a-z]/.test(ADMIN_PASSWORD)) passwordErrors.push('Password must contain lowercase letter');
    if (!/[A-Z]/.test(ADMIN_PASSWORD)) passwordErrors.push('Password must contain uppercase letter');
    if (!/[0-9]/.test(ADMIN_PASSWORD)) passwordErrors.push('Password must contain a number');
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(ADMIN_PASSWORD)) passwordErrors.push('Password must contain special character');

    if (passwordErrors.length > 0) {
      console.error('[PROD SETUP] ❌ ERROR: Password does not meet security requirements:');
      passwordErrors.forEach(err => console.error(`[PROD SETUP]    - ${err}`));
      process.exit(1);
    }

    console.log('[PROD SETUP] Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('[PROD SETUP] ✅ Connected to MongoDB');

    const boscoreDb = mongoose.connection.useDb('boscore');
    
    const adminUserSchema = new mongoose.Schema({
      username: { type: String, required: true, unique: true },
      passwordHash: { type: String, required: true },
    }, { timestamps: true });
    
    const AdminUser = boscoreDb.model('AdminUser', adminUserSchema, 'admin_users');

    // Check if admin user already exists
    const existingUser = await AdminUser.findOne({ username: ADMIN_USERNAME });
    if (existingUser) {
      console.log(`[PROD SETUP] ⚠️  Admin user "${ADMIN_USERNAME}" already exists`);
      console.log('[PROD SETUP] Skipping creation. If you need to reset the password, use:');
      console.log(`[PROD SETUP]   ADMIN_USERNAME=${ADMIN_USERNAME} ADMIN_PASSWORD=NewP@ss123 npm run reset-prod-admin`);
      process.exit(0);
    }

    // Hash password
    console.log('[PROD SETUP] Hashing password with bcrypt (10 rounds)...');
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, saltRounds);

    // Create admin user
    console.log(`[PROD SETUP] Creating admin user "${ADMIN_USERNAME}"...`);
    await AdminUser.create({
      username: ADMIN_USERNAME,
      passwordHash,
    });

    console.log('[PROD SETUP] ============================================');
    console.log('[PROD SETUP] ✅ SUCCESS: Admin user created successfully!');
    console.log('[PROD SETUP] ============================================');
    console.log(`[PROD SETUP] Username: ${ADMIN_USERNAME}`);
    console.log('[PROD SETUP] Password: (set via ADMIN_PASSWORD environment variable)');
    console.log('[PROD SETUP] Login URL: ' + (process.env.APP_URL || 'http://localhost:3006'));
    console.log('[PROD SETUP] ============================================');
    console.log('[PROD SETUP] ⚠️  IMPORTANT: Store the password securely!');
    console.log('[PROD SETUP] ⚠️  Do not commit ADMIN_PASSWORD to version control');
    console.log('[PROD SETUP] ============================================');
    
    process.exit(0);
  } catch (error: any) {
    console.error('[PROD SETUP] ❌ ERROR:', error.message);
    console.error('[PROD SETUP] Stack:', error.stack);
    process.exit(1);
  }
}

setupProductionAdmin();
