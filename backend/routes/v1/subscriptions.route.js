import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/helpers.js';
import {
  upgradePlan, confirmUpgrade,
  requestEmailVerification, verifyEmail,
  requestPhoneVerification, verifyPhone,
  requestIdentityVerification,
} from '../../controllers/subscriptions.controller.js';

const router = Router();
router.use(requireAuth);

router.post('/upgrade', asyncHandler(upgradePlan));
router.post('/confirm-upgrade', asyncHandler(confirmUpgrade));
router.post('/verify-email', asyncHandler(requestEmailVerification));
router.get('/verify-email/:token', asyncHandler(verifyEmail));
router.post('/verify-phone', asyncHandler(requestPhoneVerification));
router.post('/verify-phone/confirm', asyncHandler(verifyPhone));
router.post('/verify-identity', asyncHandler(requestIdentityVerification));

export default router;
