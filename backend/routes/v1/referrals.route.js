import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/helpers.js';
import { me } from '../../controllers/referrals.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/me', asyncHandler(me));

export default router;
