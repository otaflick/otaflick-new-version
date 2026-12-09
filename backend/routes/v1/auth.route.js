import { Router } from 'express';
import * as authController from '../../controllers/auth.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/helpers.js';
import { rateLimit } from '../../middlewares/rateLimiter.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 60_000, max: 20 });

router.post('/register', authLimiter, asyncHandler(authController.register));
router.post('/login', authLimiter, asyncHandler(authController.login));
router.get('/me', requireAuth, asyncHandler(authController.me));

export default router;
