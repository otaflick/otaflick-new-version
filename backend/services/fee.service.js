import Settings from '../models/Settings.js';

export async function getSettings() {
  return Settings.getGlobal();
}

// Platform fee: FREE accounts 5%, PRO (paid) accounts 3%. The PRO fee is
// capped at settings.proFeeCap per transaction. Percents are read from the
// admin-configurable Settings, never hard-coded in callers.
export async function calculateFees(amount, plan = 'free') {
  const settings = await getSettings();
  const percent = plan === 'pro' ? settings.proFeePercent || 3 : settings.freeFeePercent || 5;
  let platformFee = Math.round((amount * percent) / 100);
  if (plan === 'pro' && settings.proFeeCap) {
    platformFee = Math.min(platformFee, settings.proFeeCap);
  }
  return {
    platformFeePercent: percent,
    platformFee,
    currency: settings.currency,
    totalDue: amount + platformFee,
  };
}
