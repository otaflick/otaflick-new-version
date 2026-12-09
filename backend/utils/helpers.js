import crypto from 'crypto';

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Generates a unique, human-friendly referral code like OTF-1A2B3C.
// `User` is injected to avoid a circular import (helpers ← models).
export async function genUniqueReferralCode(User) {
  let code;
  do {
    code = 'OTF-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  } while (await User.exists({ referralCode: code }));
  return code;
}
