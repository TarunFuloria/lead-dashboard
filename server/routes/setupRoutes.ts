import { Router } from 'express';
import { checkSetupNeeded } from '../controllers/setupController.ts';

const router = Router();

// Public endpoint to check if setup is needed
router.get('/check', checkSetupNeeded);

export default router;
