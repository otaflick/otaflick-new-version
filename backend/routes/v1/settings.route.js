import { Router } from 'express';
import { publicPricing, checkReferralCode } from '../../controllers/settings.controller.js';
import { asyncHandler } from '../../utils/helpers.js';

const router = Router();

// Public pricing/fee configuration (consumed by the public website).
router.get('/public', asyncHandler(publicPricing));
// Public referral-code validation — no auth needed.
router.get('/referrals/check', asyncHandler(checkReferralCode));

export default router;
