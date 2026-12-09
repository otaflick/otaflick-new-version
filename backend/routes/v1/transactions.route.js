import { Router } from 'express';
import * as txController from '../../controllers/transactions.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/helpers.js';
import { rateLimit } from '../../middlewares/rateLimiter.js';
import { uploadEvidence } from '../../middlewares/upload.js';

const router = Router();
router.use(requireAuth);

// Create + list + detail
router.post('/', rateLimit({ max: 30 }), asyncHandler(txController.create));
router.get('/', asyncHandler(txController.list));

// Wallet — must be registered before /:ref or 'wallet' is captured as a ref.
router.get('/wallet', asyncHandler(txController.getWallet));
router.post('/wallet/payout-request', rateLimit({ max: 10 }), asyncHandler(txController.requestPayout));

router.get('/:ref', asyncHandler(txController.detail));

// Invitation actions (authenticated counterparty)
router.post('/:ref/accept', asyncHandler(txController.accept));
router.post('/:ref/decline', asyncHandler(txController.decline));

// Funding
router.post('/:ref/fund', rateLimit({ max: 15 }), asyncHandler(txController.fund));

// Fulfillment
router.post('/:ref/submit', asyncHandler(txController.submitMilestone));
router.post('/:ref/approve', asyncHandler(txController.approveMilestone));
router.post('/:ref/revision', asyncHandler(txController.requestRevision));
router.post('/:ref/release', asyncHandler(txController.release));

// Disputes
router.post('/:ref/dispute', rateLimit({ max: 10 }), asyncHandler(txController.openDispute));
router.post('/:ref/dispute/upload', rateLimit({ max: 20 }), uploadEvidence, asyncHandler(txController.uploadDisputeEvidence));
router.post('/:ref/dispute/respond', asyncHandler(txController.respondToDispute));
router.post('/:ref/dispute/appeal', asyncHandler(txController.appealToCourt));
router.get('/:ref/dispute', asyncHandler(txController.listDisputes));

// Communication + records
router.get('/:ref/messages', asyncHandler(txController.listMessages));
router.post('/:ref/messages', rateLimit({ max: 60 }), asyncHandler(txController.sendMessage));
router.get('/:ref/activity', asyncHandler(txController.listActivity));
router.get('/:ref/ledger', asyncHandler(txController.listLedger));

export default router;
