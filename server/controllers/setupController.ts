import { Response } from 'express';
import { db } from '../db.ts';

/**
 * Check if initial setup is needed (no admin users exist)
 * GET /api/setup/check
 */
export async function checkSetupNeeded(req: any, res: Response): Promise<void> {
  try {
    const users = await db.adminUser.findMany?.() || [];
    const needsSetup = users.length === 0;
    
    res.json({
      success: true,
      needsSetup,
      userCount: users.length,
    });
  } catch (error: any) {
    console.error('[SETUP] Error checking setup status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check setup status',
      error: error.message,
    });
  }
}
