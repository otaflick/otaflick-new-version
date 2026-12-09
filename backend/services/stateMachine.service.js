// Server-authoritative state machines. The frontend can never set a state
// directly — every transition must pass through assertTransition with all
// permission/ownership checks done in the route handlers.

export const TRANSACTION_TRANSITIONS = {
  DRAFT: ['INVITED', 'CANCELLED'],
  INVITED: ['ACCEPTED', 'DECLINED', 'CANCELLED'],
  DECLINED: [],
  ACCEPTED: ['AWAITING_FUNDING', 'CANCELLED'],
  AWAITING_FUNDING: ['FUNDED', 'CANCELLED'],
  FUNDED: ['IN_PROGRESS', 'SUBMITTED'],
  IN_PROGRESS: ['SUBMITTED', 'DISPUTED'],
  SUBMITTED: ['INSPECTION', 'DISPUTED'],
  INSPECTION: ['APPROVED', 'IN_PROGRESS', 'DISPUTED'],
  APPROVED: ['RELEASE_PENDING', 'DISPUTED'],
  RELEASE_PENDING: ['RELEASED', 'PARTIALLY_RELEASED', 'DISPUTED'],
  DISPUTED: ['UNDER_REVIEW'],
  UNDER_REVIEW: ['RESOLUTION'],
  RESOLUTION: ['RELEASED', 'PARTIALLY_RELEASED', 'REFUNDED'],
  PARTIALLY_RELEASED: ['RELEASED'],
  CANCELLED: [],
};

export const MILESTONE_TRANSITIONS = {
  PENDING: ['AWAITING_FUNDING', 'CANCELLED'],
  AWAITING_FUNDING: ['FUNDED', 'CANCELLED'],
  FUNDED: ['IN_PROGRESS', 'SUBMITTED'],
  IN_PROGRESS: ['SUBMITTED'],
  SUBMITTED: ['INSPECTION', 'DISPUTED'],
  INSPECTION: ['APPROVED', 'IN_PROGRESS', 'DISPUTED'],
  APPROVED: ['RELEASE_PENDING', 'DISPUTED'],
  RELEASE_PENDING: ['RELEASED', 'DISPUTED'],
  DISPUTED: ['UNDER_REVIEW'],
  UNDER_REVIEW: ['RELEASED', 'REFUNDED', 'RELEASE_PENDING', 'IN_PROGRESS'],
  REFUNDED: [],
  CANCELLED: [],
};

export function assertTransition(map, from, to) {
  const allowed = map[from];
  if (!allowed || !allowed.includes(to)) {
    const err = new Error(`Invalid state transition: ${from} → ${to}`);
    err.status = 409;
    throw err;
  }
}

export function canTransition(map, from, to) {
  return Boolean(map[from]?.includes(to));
}
