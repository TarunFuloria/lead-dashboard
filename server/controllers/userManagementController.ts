import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.ts';
import { AuthRequest } from '../middleware/auth.ts';

// Password policy validation
const validatePassword = (password: string): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (password.length > 128) {
    errors.push('Password must not exceed 128 characters');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  // Check for common weak passwords
  const commonPasswords = ['password', '123456', 'qwerty', 'admin', 'letmein', 'welcome'];
  if (commonPasswords.some(common => password.toLowerCase().includes(common))) {
    errors.push('Password contains common patterns and is too weak');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
};

// Username validation
const validateUsername = (username: string): { valid: boolean; error?: string } => {
  if (!username || username.trim().length === 0) {
    return { valid: false, error: 'Username is required' };
  }
  
  if (username.length < 3) {
    return { valid: false, error: 'Username must be at least 3 characters long' };
  }
  
  if (username.length > 50) {
    return { valid: false, error: 'Username must not exceed 50 characters' };
  }
  
  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    return { valid: false, error: 'Username can only contain letters, numbers, underscores, and hyphens' };
  }
  
  return { valid: true };
};

/**
 * Get all admin users
 * GET /api/users
 */
export async function getAllUsers(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const users = await db.adminUser.findMany?.() || [];
    
    // Return users without password hashes
    const safeUsers = users.map((user: any) => ({
      id: user.id,
      username: user.username,
      isDefault: user.isDefault || false,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }));

    res.json({
      success: true,
      data: safeUsers,
    });
  } catch (error: any) {
    console.error('[USER MANAGEMENT] Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message,
    });
  }
}

/**
 * Create a new admin user
 * POST /api/users
 */
export async function createUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { username, password } = req.body;

    // Validate username
    const usernameValidation = validateUsername(username);
    if (!usernameValidation.valid) {
      res.status(400).json({
        success: false,
        message: usernameValidation.error,
      });
      return;
    }

    // Validate password
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      res.status(400).json({
        success: false,
        message: 'Password does not meet security requirements',
        errors: passwordValidation.errors,
      });
      return;
    }

    // Check if user already exists
    const existingUser = await db.adminUser.findUnique({
      where: { username: username.trim() },
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'Username already exists',
      });
      return;
    }

    // Hash password with bcrypt (10 rounds)
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user
    const newUser = await db.adminUser.create({
      data: {
        username: username.trim(),
        passwordHash,
      },
    });

    console.log(`[USER MANAGEMENT] User created: ${username} by: ${req.user.username}`);

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        id: newUser.id,
        username: newUser.username,
        createdAt: newUser.createdAt,
      },
    });
  } catch (error: any) {
    console.error('[USER MANAGEMENT] Error creating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user',
      error: error.message,
    });
  }
}

/**
 * Update an admin user (password only)
 * PUT /api/users/:id
 */
export async function updateUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { id } = req.params;
    const { password } = req.body;

    if (!password) {
      res.status(400).json({
        success: false,
        message: 'Password is required',
      });
      return;
    }

    // Validate password
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      res.status(400).json({
        success: false,
        message: 'Password does not meet security requirements',
        errors: passwordValidation.errors,
      });
      return;
    }

    // Check if user exists
    const existingUser = await db.adminUser.findUnique({ where: { id } });
    if (!existingUser) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    // Hash new password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Update user
    const updatedUser = await db.adminUser.update({
      where: { id },
      data: { passwordHash },
    });

    console.log(`[USER MANAGEMENT] User password updated: ${existingUser.username} by: ${req.user.username}`);

    res.json({
      success: true,
      message: 'User updated successfully',
      data: {
        id: updatedUser.id,
        username: updatedUser.username,
        updatedAt: updatedUser.updatedAt,
      },
    });
  } catch (error: any) {
    console.error('[USER MANAGEMENT] Error updating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user',
      error: error.message,
    });
  }
}

/**
 * Delete an admin user
 * DELETE /api/users/:id
 */
export async function deleteUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    // Prevent users from deleting themselves
    if (id === req.user.id) {
      res.status(400).json({
        success: false,
        message: 'You cannot delete your own account',
      });
      return;
    }

    // Check if user exists
    const existingUser = await db.adminUser.findUnique({ where: { id } });
    if (!existingUser) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    // Delete user
    await db.adminUser.delete?.({ where: { id } }) || await db.adminUser.findUnique({ where: { id } }).then((user: any) => {
      if (user) return user.delete?.();
    });

    console.log(`[USER MANAGEMENT] User deleted: ${existingUser.username} by: ${req.user.username}`);

    res.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error: any) {
    console.error('[USER MANAGEMENT] Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      error: error.message,
    });
  }
}

/**
 * Get password policy requirements
 * GET /api/users/password-policy
 */
export async function getPasswordPolicy(req: AuthRequest, res: Response): Promise<void> {
  res.json({
    success: true,
    policy: {
      minLength: 8,
      maxLength: 128,
      requireLowercase: true,
      requireUppercase: true,
      requireNumber: true,
      requireSpecialChar: true,
      description: 'Password must be 8-128 characters with at least one lowercase letter, one uppercase letter, one number, and one special character. Common patterns are not allowed.',
    },
  });
}
