import { Router } from 'express';
import authRoutes from './auth.route.js';
import transactionRoutes from './transactions.route.js';
import invitationRoutes from './invitations.route.js';
import paymentRoutes from './payments.route.js';
import adminRoutes from './admin.route.js';
import settingsRoutes from './settings.route.js';
import subscriptionsRoutes from './subscriptions.route.js';
import referralRoutes from './referrals.route.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/transactions', transactionRoutes);
router.use('/invitations', invitationRoutes);
router.use('/payments', paymentRoutes);
router.use('/admin', adminRoutes);
router.use('/settings', settingsRoutes);
router.use('/subscriptions', subscriptionsRoutes);
router.use('/referrals', referralRoutes);

export default router;
