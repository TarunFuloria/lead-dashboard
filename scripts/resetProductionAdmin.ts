import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

/**
 * Production Admin Password Reset Script
 * 
 * This script resets the admin user password in production.
 * It reads credentials from environment variables for security.
 * 
 * Environment Variables Required:
 * - MONGO_URI: MongoDB connection string
 * - ADMIN_USERNAME: Admin username to reset (default: admin)
 * - ADMIN_PASSWORD: New strong password (REQUIRED)
 * 
 * Usage:
 * ADMIN_USERNAME=myuser ADMIN_PASSWORD=NewSecureP@ss123 npm run reset-prod-admin
 */

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/?authSource=admin';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function resetProductionAdmin() {
  try {
    console.log('[PROD RESET] ============================================');
    console.log('[PROD RESET] Starting production admin password reset...');
    console.log('[PROD RESET] ============================================');

    // Validate environment variables
    if (!ADMIN_PASSWORD) {
      console.error('[PROD RESET] ❌ ERROR: ADMIN_PASSWORD environment variable is required');
      console.error('[PROD RESET] Usage: ADMIN_PASSWORD=NewSecureP@ss123 npm run reset-prod-admin');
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
      console.error('[PROD RESET] ❌ ERROR: Password does not meet security requirements:');
      passwordErrors.forEach(err => console.error(`[PROD RESET]    - ${err}`));
      process.exit(1);
    }

    console.log('[PROD RESET] Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('[PROD RESET] ✅ Connected to MongoDB');

    const boscoreDb = mongoose.connection.useDb('boscore');
    
    const adminUserSchema = new mongoose.Schema({
      username: { type: String, required: true, unique: true },
      passwordHash: { type: String, required: true },
    }, { timestamps: true });
    
    const AdminUser = boscoreDb.model('AdminUser', adminUserSchema, 'admin_users');

    // Check if admin user exists
    const existingUser = await AdminUser.findOne({ username: ADMIN_USERNAME });
    if (!existingUser) {
      console.log(`[PROD RESET] ⚠️  Admin user "${ADMIN_USERNAME}" does not exist`);
      console.log('[PROD RESET] Creating new admin user instead...');
      
      // Hash password
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, saltRounds);
      
      await AdminUser.create({
        username: ADMIN_USERNAME,
        passwordHash,
      });
      
      console.log('[PROD RESET] ✅ Admin user created successfully');
    } else {
      // Update existing user
      console.log(`[PROD RESET] Updating password for "${ADMIN_USERNAME}"...`);
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, saltRounds);
      
      await AdminUser.updateOne({ username: ADMIN_USERNAME }, { passwordHash });
      console.log('[PROD RESET] ✅ Password updated successfully');
    }

    console.log('[PROD RESET] ============================================');
    console.log('[PROD RESET] ✅ SUCCESS: Password reset complete!');
    console.log('[PROD RESET] ============================================');
    console.log(`[PROD RESET] Username: ${ADMIN_USERNAME}`);
    console.log('[PROD RESET] Password: (set via ADMIN_PASSWORD environment variable)');
    console.log('[PROD RESET] Login URL: ' + (process.env.APP_URL || 'http://localhost:3006'));
    console.log('[PROD RESET] ============================================');
    console.log('[PROD RESET] ⚠️  IMPORTANT: Store the password securely!');
    console.log('[PROD RESET] ============================================');
    
    process.exit(0);
  } catch (error: any) {
    console.error('[PROD RESET] ❌ ERROR:', error.message);
    console.error('[PROD RESET] Stack:', error.stack);
    process.exit(1);
  }
}

resetProductionAdmin();
