import { Router } from 'express';
import express from 'express';
import * as paymentsController from '../../controllers/payments.controller.js';
import { requireAuth } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/helpers.js';
import { rateLimit } from '../../middlewares/rateLimiter.js';

const router = Router();

// Provider webhook. Raw body is required for signature verification.
router.post('/webhook', express.raw({ type: '*/*' }), asyncHandler(paymentsController.webhook));

// DEV ONLY — simulated provider checkout confirmation for the mock provider.
router.post('/mock/:reference/confirm', rateLimit({ max: 60 }), asyncHandler(paymentsController.mockConfirm));

// Static routes MUST be registered before /:reference.
router.get('/banks', requireAuth, asyncHandler(paymentsController.listBanks));
router.post('/bank/resolve', requireAuth, rateLimit({ max: 20 }), asyncHandler(paymentsController.resolveBankAccount));
router.post('/bank-account', requireAuth, rateLimit({ max: 10 }), asyncHandler(paymentsController.saveBankAccount));
router.get('/bank-account', requireAuth, asyncHandler(paymentsController.getBankAccount));

router.get('/:reference', requireAuth, asyncHandler(paymentsController.getPayment));

// Server-side payment verification (fallback when webhooks can't reach us,
// e.g. localhost). Idempotent — the return page calls this after checkout.
router.post('/:reference/verify', requireAuth, rateLimit({ max: 30 }), asyncHandler(paymentsController.verifyPayment));

export default router;
