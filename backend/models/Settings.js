import mongoose from 'mongoose';

// Admin-configurable platform settings. NEVER hard-code these values in
// business logic — always read them from here.
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    // Platform fees: FREE plan 5%, PRO plan 3% — the PRO fee is capped per
    // transaction at proFeeCap (₦).
    freeFeePercent: { type: Number, default: 5 },
    proFeePercent: { type: Number, default: 3 },
    proFeeCap: { type: Number, default: 4500 },
    // PRO subscription tiers (₦): 1 month, 6 months, 12 months.
    proPrice1Month: { type: Number, default: 1000 },
    proPrice6Months: { type: Number, default: 4000 },
    proPrice12Months: { type: Number, default: 7000 },
    // Referral rewards: a user earns this % of a referred user's FIRST
    // subscription payment, credited to their wallet.
    referralCommissionPercent: { type: Number, default: 40 },
    // Online court escalation fee, % of the transaction amount, paid by EACH party.
    courtFeePercent: { type: Number, default: 5 },
    currency: { type: String, default: 'NGN' },
    defaultInspectionHours: { type: Number, default: 48 },
    minTransactionAmount: { type: Number, default: 1000 },
    newAccountTransactionLimit: { type: Number, default: 500000 },
    riskHighValueThreshold: { type: Number, default: 2000000 },
    supportedPaymentProviders: { type: [String], default: ['paystack'] },
    activePaymentProvider: { type: String, default: 'paystack' },
    paystackPublicKey: { type: String, default: '' },
    paystackSecretKey: { type: String, default: '' },
    platformWallet: { type: String, default: '' },
  },
  { timestamps: true }
);

// One-off backfills for pre-existing settings docs so the latest defaults are
// applied without clobbering admin-tuned values. Only fields that are missing
// (or still equal the old hard-coded default) get updated.
const LATEST_DEFAULTS = {
  proFeeCap: 4500,
  proPrice1Month: 1000,
  proPrice6Months: 4000,
  proPrice12Months: 7000,
  referralCommissionPercent: 40,
  courtFeePercent: 5,
};

settingsSchema.statics.getGlobal = async function () {
  let doc = await this.findOne({ key: 'global' });
  if (!doc) doc = await this.create({ key: 'global' });
  else {
    let changed = false;
    for (const [k, v] of Object.entries(LATEST_DEFAULTS)) {
      if (doc[k] === undefined || doc[k] === null || doc[k] === 0) {
        doc[k] = v;
        changed = true;
      }
    }
    if (changed) await doc.save();
  }
  return doc;
};

export default mongoose.model('Settings', settingsSchema);
