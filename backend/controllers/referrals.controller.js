import User from '../models/User.js';
import Referral from '../models/Referral.js';
import { genUniqueReferralCode } from '../utils/helpers.js';

// Lazily backfills a referral code for users created before codes existed.
async function ensureReferralCode(user) {
  if (user.referralCode) return user.referralCode;
  user.referralCode = await genUniqueReferralCode(User);
  await user.save();
  return user.referralCode;
}

// GET /api/referrals/me
// The current user's referral code, stats and recent referral activity.
export async function me(req, res) {
  const code = await ensureReferralCode(req.user);
  const referrals = await Referral.find({ referrer: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({
    referral: {
      code,
      totalReferrals: req.user.totalReferrals || 0,
      earnings: req.user.referralEarnings || 0,
      referrals: referrals.map((r) => ({
        id: String(r._id),
        plan: r.plan,
        amountPaid: r.amountPaid,
        commission: r.commission,
        createdAt: r.createdAt,
      })),
    },
  });
}
