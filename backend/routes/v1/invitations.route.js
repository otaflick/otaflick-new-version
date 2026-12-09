import { Router } from 'express';
import * as invitationsController from '../../controllers/invitations.controller.js';
import { asyncHandler } from '../../utils/helpers.js';

const router = Router();

// Public invitation view — no auth required (works for non-account users too)
router.get('/:ref', asyncHandler(invitationsController.getInvitation));
// Guest accept — auto-creates account from invited email if no user is logged in
router.post('/:ref/accept', asyncHandler(invitationsController.acceptInvitation));
// Guest decline — no auth required
router.post('/:ref/decline', asyncHandler(invitationsController.declineInvitation));

export default router;
