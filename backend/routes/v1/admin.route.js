import { Router } from 'express';
import * as adminController from '../../controllers/admin.controller.js';
import { requireAuth, requireAdmin } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/helpers.js';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/overview', asyncHandler(adminController.overview));
router.get('/transactions', asyncHandler(adminController.listTransactions));
router.get('/users', asyncHandler(adminController.listUsers));
router.get('/disputes', asyncHandler(adminController.listDisputes));
router.post('/disputes/:id/resolve', asyncHandler(adminController.resolveDispute));
router.post('/disputes/:id/message', asyncHandler(adminController.disputeMessage));
router.post('/disputes/:id/collect-fee', asyncHandler(adminController.collectCourtFee));
router.get('/audit-logs', asyncHandler(adminController.auditLogs));
router.get('/payouts', asyncHandler(adminController.listPayouts));
router.post('/payouts/:id/process', asyncHandler(adminController.processPayout));
router.get('/settings', asyncHandler(adminController.getSettings));
router.put('/settings', asyncHandler(adminController.updateSettings));
router.get('/referrals', asyncHandler(adminController.listReferrals));
router.post('/transactions/:ref/mark-paid', asyncHandler(adminController.markPaid));
router.post('/transactions/:ref/cancel', asyncHandler(adminController.cancelTransaction));
router.post('/transactions/:ref/manual-release', asyncHandler(adminController.manualRelease));

export default router;
