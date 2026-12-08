import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';

// keyGenerator receives (req, res); ipKeyGenerator expects the IP string.
// Passing ipKeyGenerator directly keyed every request by the req object,
// putting all clients into one shared bucket.
const clientIpKey = (req: Request): string => ipKeyGenerator(req.ip ?? 'unknown');

// Store for login attempts by IP
const loginAttempts = new Map<string, { count: number; resetTime: number }>();

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of loginAttempts.entries()) {
    if (now > data.resetTime) {
      loginAttempts.delete(ip);
    }
  }
}, 5 * 60 * 1000).unref(); // don't keep the process alive just for cleanup

// Rate limiter for login endpoint - stricter limits
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per 15 minutes
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      message: 'Too many login attempts. Please try again after 15 minutes.',
    });
  },
  // Key by client IP (IPv6 grouped by /56 subnet)
  keyGenerator: clientIpKey,
});

// Rate limiter for general API endpoints
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per 15 minutes
  message: {
    success: false,
    message: 'Too many requests. Please slow down.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: clientIpKey,
});

// Rate limiter for user management operations (create/delete)
export const userManagementRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 user management operations per hour
  message: {
    success: false,
    message: 'Too many user management operations. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: clientIpKey,
});

// Middleware to track and block suspicious login patterns
export const loginAttemptTracker = (req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();

  if (loginAttempts.has(ip)) {
    const attempt = loginAttempts.get(ip)!;
    
    // Reset if window expired
    if (now > attempt.resetTime) {
      loginAttempts.set(ip, { count: 1, resetTime: now + 15 * 60 * 1000 });
    } else {
      // Increment count
      attempt.count++;
      
      // Block if exceeded limit
      if (attempt.count > 5) {
        const remainingTime = Math.ceil((attempt.resetTime - now) / 1000 / 60);
        return res.status(429).json({
          success: false,
          message: `Account locked due to too many failed attempts. Try again in ${remainingTime} minutes.`,
        });
      }
    }
  } else {
    loginAttempts.set(ip, { count: 1, resetTime: now + 15 * 60 * 1000 });
  }

  next();
};

// Function to reset login attempts for a specific IP (useful after successful login)
export const resetLoginAttempts = (ip: string) => {
  loginAttempts.delete(ip);
};

// Function to get remaining attempts for an IP
export const getRemainingAttempts = (ip: string): number => {
  const attempt = loginAttempts.get(ip);
  if (!attempt) return 5;
  const now = Date.now();
  if (now > attempt.resetTime) return 5;
  return Math.max(0, 5 - attempt.count);
};
