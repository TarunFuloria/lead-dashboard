import { Router } from 'express';
import { login, changePassword, getProfile } from '../controllers/authController.ts';
import { authenticateToken } from '../middleware/auth.ts';
import { loginRateLimiter, loginAttemptTracker, resetLoginAttempts } from '../middleware/rateLimiter.ts';

const router = Router();

// Public authentication endpoint with rate limiting
router.post('/login', loginAttemptTracker, loginRateLimiter, login);

// Protected endpoints requiring valid JWT
router.post('/change-password', authenticateToken, changePassword);
router.get('/me', authenticateToken, getProfile);

export default router;
