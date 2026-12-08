import { Router } from 'express';
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  getPasswordPolicy,
} from '../controllers/userManagementController.ts';
import { authenticateToken } from '../middleware/auth.ts';
import { userManagementRateLimiter } from '../middleware/rateLimiter.ts';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Get password policy (public for authenticated users)
router.get('/password-policy', getPasswordPolicy);

// Get all users
router.get('/', getAllUsers);

// Create new user (with rate limiting)
router.post('/', userManagementRateLimiter, createUser);

// Update user
router.put('/:id', userManagementRateLimiter, updateUser);

// Delete user (with rate limiting)
router.delete('/:id', userManagementRateLimiter, deleteUser);

export default router;
