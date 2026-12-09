import { getSettings } from '../services/fee.service.js';
import User from '../models/User.js';

// GET /api/settings/public
// Public pricing/fee configuration (consumed by the public website).
export async function publicPricing(_req, res) {
  const s = await getSettings();
  res.json({
    pricing: {
      currency: s.currency,
      freeFeePercent: s.freeFeePercent,
      proFeePercent: s.proFeePercent,
      proFeeCap: s.proFeeCap,
      proPrice1Month: s.proPrice1Month,
      proPrice6Months: s.proPrice6Months,
      proPrice12Months: s.proPrice12Months,
      referralCommissionPercent: s.referralCommissionPercent,
      defaultInspectionHours: s.defaultInspectionHours,
    },
  });
}

// GET /api/settings/referrals/check?code=OTF-XXXX
// Public, unauthenticated referral-code validation (used by the pricing page,
// registration and the PRO upgrade flow). Codes belong to normal users.
export async function checkReferralCode(req, res) {
  const code = String(req.query.code || '').trim().toUpperCase();
  if (!code) return res.json({ valid: false, message: 'Enter a referral code' });

  const user = await User.findOne({ referralCode: code }).select('name referralCode').lean();
  if (!user) return res.json({ valid: false, message: 'This referral code is invalid' });

  res.json({
    valid: true,
    referrer: { name: user.name, code: user.referralCode },
  });
}
