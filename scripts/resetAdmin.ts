import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/?authSource=admin';

async function resetAdminUser() {
  try {
    console.log('[SETUP] Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('[SETUP] Connected to MongoDB');

    const boscoreDb = mongoose.connection.useDb('boscore');
    
    const adminUserSchema = new mongoose.Schema({
      username: { type: String, required: true, unique: true },
      passwordHash: { type: String, required: true },
    }, { timestamps: true });
    
    const AdminUser = boscoreDb.model('AdminUser', adminUserSchema, 'admin_users');

    // Get password from command line
    const password = process.argv[2];
    if (!password) {
      console.error('[SETUP] Error: Please provide a password as an argument.');
      console.error('[SETUP] Usage: npm run reset-admin <password>');
      console.error('[SETUP] Example: npm run reset-admin MySecureP@ssw0rd!');
      process.exit(1);
    }

    // Validate password strength
    if (password.length < 8) {
      console.error('[SETUP] Error: Password must be at least 8 characters long.');
      process.exit(1);
    }

    // Check if admin user exists
    const existingUser = await AdminUser.findOne({ username: 'admin' });
    
    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    if (existingUser) {
      // Update existing user
      await AdminUser.updateOne({ username: 'admin' }, { passwordHash });
      console.log('[SETUP] Admin user password updated successfully!');
    } else {
      // Create new admin user
      await AdminUser.create({
        username: 'admin',
        passwordHash,
      });
      console.log('[SETUP] Admin user created successfully!');
    }

    console.log('[SETUP] Username: admin');
    console.log('[SETUP] Password: (the password you provided)');
    console.log('[SETUP] Please log in at http://localhost:3006');
    
    process.exit(0);
  } catch (error: any) {
    console.error('[SETUP] Error resetting admin user:', error.message);
    process.exit(1);
  }
}

resetAdminUser();
