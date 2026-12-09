// End-to-end smoke test of the Otaflick transaction engine (spec §92–96).
// Run: node test/smoke.js  (uses an in-memory MongoDB)
import 'dotenv/config';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.PAYMENT_SECRET = process.env.PAYMENT_SECRET || 'mock_webhook_secret';
process.env.PAYMENT_PROVIDER = 'mock';
process.env.CLIENT_URL = 'http://localhost:5173';

const { MongoMemoryServer } = await import('mongodb-memory-server');
const mongod = await MongoMemoryServer.create();
process.env.MONGO_URI = mongod.getUri('otaflick');
console.log('[test] in-memory MongoDB started');

const { connectDB } = await import('../config/db.js');
await connectDB(process.env.MONGO_URI);

const { default: mongoose } = await import('mongoose');
const { default: User } = await import('../models/User.js');
const { default: bcryptjs } = await import('bcryptjs');
const { default: app } = await import('../app.js');

const server = app.listen(0);
const PORT = server.address().port;
const BASE = `http://localhost:${PORT}/api`;

let failures = 0;
function check(name, cond, extra = '') {
  if (cond) console.log(`  ✓ ${name}`);
  else { failures++; console.error(`  ✗ ${name} ${extra}`); }
}

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* ignore */ }
  return { status: res.status, data };
}

// --- Seed users
const hash = await bcryptjs.hash('Passw0rd!', 12);
await User.create({ name: 'John Client', email: 'client@test.com', passwordHash: hash, plan: 'free' });
await User.create({ name: 'Jane Developer', email: 'dev@test.com', passwordHash: hash, plan: 'free' });
await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin' });
const clientLogin = await call('POST', '/auth/login', { body: { email: 'client@test.com', password: 'Passw0rd!' } });
const devLogin = await call('POST', '/auth/login', { body: { email: 'dev@test.com', password: 'Passw0rd!' } });
const adminLogin = await call('POST', '/auth/login', { body: { email: 'admin@test.com', password: 'Passw0rd!' } });
const clientToken = clientLogin.data.token;
const devToken = devLogin.data.token;
const adminToken = adminLogin.data.token;
check('auth: register/login works', Boolean(clientToken && devToken && adminToken));

// --- TEST 1: complete transaction flow (§92)
console.log('\nTEST 1 — Complete transaction lifecycle');
const created = await call('POST', '/transactions', {
  token: clientToken,
  body: {
    type: 'service', creatorRole: 'buyer', title: 'Website Development', description: 'Test project',
    totalAmount: 100000, counterparty: { name: 'Jane Developer', email: 'dev@test.com' }, inspectionHours: 48,
    milestones: [
      { name: 'Requirements + UI', amount: 30000 },
      { name: 'Development', amount: 40000 },
      { name: 'Final delivery', amount: 30000 },
    ],
  },
});
check('transaction created as INVITED', created.status === 201 && created.data.transaction.status === 'INVITED');
const ref = created.data.transaction.ref;
check('fee calculated server-side (5% free plan)', created.data.transaction.platformFee === 5000);

const strangerAccept = await call('POST', `/transactions/${ref}/accept`, { token: adminToken });
check('unrelated user cannot accept (403)', strangerAccept.status === 403);

const accepted = await call('POST', `/transactions/${ref}/accept`, { token: devToken });
check('developer accepts → AWAITING_FUNDING', accepted.status === 200 && accepted.data.transaction.status === 'AWAITING_FUNDING');

const fund = await call('POST', `/transactions/${ref}/fund`, { token: clientToken });
check('fund returns checkout URL', fund.status === 200 && fund.data.checkoutUrl.includes('/mock-pay/'));
const detail = await call('GET', `/transactions/${ref}`, { token: clientToken });
check('still AWAITING_FUNDING before webhook (§94)', detail.data.transaction.status === 'AWAITING_FUNDING');

const confirm1 = await call('POST', `/payments/mock/${fund.data.reference}/confirm`);
check('webhook confirms payment', confirm1.status === 200 && confirm1.data.received === true);
const confirmDup = await call('POST', `/payments/mock/${fund.data.reference}/confirm`);
check('duplicate webhook ignored (idempotent, §95)', confirmDup.data.duplicate === true);

const funded = await call('GET', `/transactions/${ref}`, { token: devToken });
check('FUNDED only after verified webhook (Rule 1)', funded.data.transaction.status === 'FUNDED');
check('all milestones FUNDED', funded.data.transaction.milestones.every((m) => m.status === 'FUNDED'));

const badApprove = await call('POST', `/transactions/${ref}/approve`, { token: devToken, body: { milestoneIndex: 1 } });
check('seller cannot approve own work (403, Rule 3)', badApprove.status === 403);

const submitted = await call('POST', `/transactions/${ref}/submit`, {
  token: devToken,
  body: { milestoneIndex: 1, message: 'Requirements doc + UI designs', links: ['https://example.com/ui'] },
});
check('milestone submitted → INSPECTION', submitted.status === 200 && submitted.data.transaction.status === 'INSPECTION');

const earlyRelease = await call('POST', `/transactions/${ref}/release`, { token: devToken, body: { milestoneIndex: 1 } });
check('release before approval rejected (409, §37)', earlyRelease.status === 409);

// client approves M1 → RELEASE_PENDING
const approved = await call('POST', `/transactions/${ref}/approve`, { token: clientToken, body: { milestoneIndex: 1 } });
check('client approves M1 → RELEASE_PENDING', approved.status === 200 && approved.data.transaction.milestones[0].status === 'RELEASE_PENDING', JSON.stringify(approved.data));

const released = await call('POST', `/transactions/${ref}/release`, { token: devToken, body: { milestoneIndex: 1 } });
check('M1 released after payout confirmation (§51)', released.status === 200 && released.data.transaction.milestones[0].status === 'RELEASED');
check('transaction PARTIALLY_RELEASED', released.data.transaction.status === 'PARTIALLY_RELEASED');
check('M2/M3 remain independent (§96)', released.data.transaction.milestones[1].status === 'FUNDED' && released.data.transaction.milestones[2].status === 'FUNDED');

const ledger = await call('GET', `/transactions/${ref}/ledger`, { token: clientToken });
const types = ledger.data.entries.map((e) => e.type);
check('ledger has FUNDING + PLATFORM_FEE + RELEASE (§50)', ['FUNDING', 'PLATFORM_FEE', 'RELEASE'].every((t) => types.includes(t)));
const activity = await call('GET', `/transactions/${ref}/activity`, { token: clientToken });
check('activity timeline recorded (§49)', activity.data.activity.length >= 6);

// finish M2 + M3
const s2 = await call('POST', `/transactions/${ref}/submit`, { token: devToken, body: { milestoneIndex: 2, message: 'Dev complete' } });
const a2 = await call('POST', `/transactions/${ref}/approve`, { token: clientToken, body: { milestoneIndex: 2 } });
const r2 = await call('POST', `/transactions/${ref}/release`, { token: devToken, body: { milestoneIndex: 2 } });
const s3 = await call('POST', `/transactions/${ref}/submit`, { token: devToken, body: { milestoneIndex: 3, message: 'Final delivery' } });
const a3 = await call('POST', `/transactions/${ref}/approve`, { token: clientToken, body: { milestoneIndex: 3 } });
const final = await call('POST', `/transactions/${ref}/release`, { token: devToken, body: { milestoneIndex: 3 } });
check('all milestones released → RELEASED (§92)', final.data.transaction?.status === 'RELEASED',
  JSON.stringify({ s2, a2: { s: a2.status, m: a2.data?.message }, r2: { s: r2.status, m: r2.data?.message }, s3: { s: s3.status, m: s3.data?.message }, a3: { s: a3.status, m: a3.data?.message }, f: { s: final.status, m: final.data?.message } }));

// --- TEST 2: dispute flow (§93)
console.log('\nTEST 2 — Dispute flow');
const created2 = await call('POST', '/transactions', {
  token: clientToken,
  body: {
    type: 'product', creatorRole: 'buyer', title: 'MacBook', totalAmount: 50000,
    counterparty: { name: 'Jane Developer', email: 'dev@test.com' }, inspectionHours: 48,
  },
});
const ref2 = created2.data.transaction.ref;
await call('POST', `/transactions/${ref2}/accept`, { token: devToken });
const fund2 = await call('POST', `/transactions/${ref2}/fund`, { token: clientToken });
await call('POST', `/payments/mock/${fund2.data.reference}/confirm`);
await call('POST', `/transactions/${ref2}/submit`, { token: devToken, body: { message: 'MacBook delivered' } });

const disputed = await call('POST', `/transactions/${ref2}/dispute`, {
  token: clientToken,
  body: { reason: 'Damaged product', description: 'Screen cracked on arrival. Photo: https://evidence.com/img.jpg' },
});
check('dispute opened → DISPUTED', disputed.status === 201 && disputed.data.transaction.status === 'DISPUTED');

await call('POST', `/transactions/${ref2}/dispute/respond`, { token: devToken, body: { message: 'Item packaged properly, proof attached.' } });
const resolved = await call('POST', `/admin/disputes/${disputed.data.dispute._id}/resolve`, {
  token: adminToken,
  body: { resolution: 'REFUND', reason: 'Evidence supports the buyer claim.' },
});
check('admin resolves → REFUNDED', resolved.status === 200 && resolved.data.transaction.status === 'REFUNDED');

const ledger2 = await call('GET', `/transactions/${ref2}/ledger`, { token: clientToken });
check('refund ledger entry recorded', ledger2.data.entries.some((e) => e.type === 'REFUND'));

const noReason = await call('POST', `/admin/disputes/${disputed.data.dispute._id}/resolve`, {
  token: adminToken, body: { resolution: 'REFUND', reason: '' },
});
check('resolution without reason rejected (400)', noReason.status === 400);

// --- TEST 3: security & validation (§69)
console.log('\nTEST 3 — Security checks');
const adminView = await call('GET', `/transactions/${ref}`, { token: adminToken });
check('admin can view any transaction', adminView.status === 200);
const unauthorizedFund = await call('POST', `/transactions/${ref2}/fund`, { token: devToken });
check('seller cannot fund as buyer (403)', unauthorizedFund.status === 403);
const noAuth = await call('GET', '/transactions');
check('unauthenticated request rejected (401)', noAuth.status === 401);
const badMs = await call('POST', '/transactions', {
  token: clientToken,
  body: {
    type: 'service', creatorRole: 'buyer', title: 'Bad', totalAmount: 1000,
    counterparty: { email: 'dev@test.com' },
    milestones: [{ name: 'A', amount: 600 }, { name: 'B', amount: 500 }],
  },
});
check('milestones must sum to total (400, §24)', badMs.status === 400);

// --- TEST 4: user referrals, PRO tiers & fee cap
console.log('\nTEST 4 — User referrals & PRO pricing');
const referrerReg = await call('POST', '/auth/register', { body: { name: 'Referrer', email: 'referrer@test.com', password: 'Passw0rd!' } });
const referrerToken = referrerReg.data.token;
const refMe = await call('GET', '/referrals/me', { token: referrerToken });
const refCode = refMe.data.referral?.code;
check('every user gets a unique referral code', Boolean(refCode && /^OTF-[0-9A-F]{6}$/.test(refCode)));

const referredReg = await call('POST', '/auth/register', {
  body: { name: 'Referred', email: 'referred@test.com', password: 'Passw0rd!', referralCode: refCode },
});
const referredToken = referredReg.data.token;
check('referred user registered with code', Boolean(referredToken));

const badUpgrade = await call('POST', '/subscriptions/upgrade', {
  token: referredToken, body: { plan: 'pro', duration: '1month', referralCode: 'OTF-NOPE99' },
});
check('invalid referral code rejected (400)', badUpgrade.status === 400);

const upgrade = await call('POST', '/subscriptions/upgrade', {
  token: referredToken, body: { plan: 'pro', duration: '1month' },
});
check('1-month tier charges ₦1,000', upgrade.data.amount === 1000);
check('stored registration code applied to payment', upgrade.data.referralCode === refCode);

// Tier pricing: a fresh user can price-check each duration.
const tierUser = await call('POST', '/auth/register', { body: { name: 'Tier', email: 'tier@test.com', password: 'Passw0rd!' } });
const tierToken = tierUser.data.token;
const t1 = await call('POST', '/subscriptions/upgrade', { token: tierToken, body: { plan: 'pro', duration: '1month' } });
check('1-month tier = ₦1,000', t1.data.amount === 1000);
const t6 = await call('POST', '/subscriptions/upgrade', { token: tierToken, body: { plan: 'pro', duration: '6months' } });
check('6-month tier = ₦4,000', t6.data.amount === 4000);
const t12 = await call('POST', '/subscriptions/upgrade', { token: tierToken, body: { plan: 'pro', duration: '12months' } });
check('12-month tier = ₦7,000', t12.data.amount === 7000);

await call('POST', `/payments/mock/${upgrade.data.reference}/confirm`);

const refMe2 = await call('GET', '/referrals/me', { token: referrerToken });
check('referrer earns 40% of ₦1,000 (₦400)', refMe2.data.referral?.earnings === 400);
check('referral counted', refMe2.data.referral?.totalReferrals === 1);

const refWallet = await call('GET', '/transactions/wallet', { token: referrerToken });
check('commission credited to referrer wallet', refWallet.data.balance === 400);

const adminRefs = await call('GET', '/admin/referrals', { token: adminToken });
check('admin referrals overview works', adminRefs.status === 200 && adminRefs.data.totals?.referrals === 1);

// PRO fee cap: 3% of ₦200,000 = ₦6,000 → capped at ₦4,500
await User.updateOne({ email: 'dev@test.com' }, { plan: 'pro' });
const bigTx = await call('POST', '/transactions', {
  token: devToken,
  body: {
    type: 'product', creatorRole: 'buyer', title: 'Big pro transaction', totalAmount: 200000,
    counterparty: { name: 'John Client', email: 'client@test.com' }, inspectionHours: 48,
  },
});
check('PRO fee capped at ₦4,500', bigTx.data.transaction?.platformFee === 4500, JSON.stringify(bigTx.data));
await User.updateOne({ email: 'dev@test.com' }, { plan: 'free' });

// --- TEST 5: admin money controls (no-wallet flow: mark paid + manual release)
console.log('\nTEST 5 — Admin manual payout & mark-paid');
const created3 = await call('POST', '/transactions', {
  token: clientToken,
  body: {
    type: 'product', creatorRole: 'buyer', title: 'Manual payout test', totalAmount: 20000,
    counterparty: { name: 'Jane Developer', email: 'dev@test.com' }, inspectionHours: 48,
  },
});
const ref3 = created3.data.transaction.ref;
await call('POST', `/transactions/${ref3}/accept`, { token: devToken });
const fund3 = await call('POST', `/transactions/${ref3}/fund`, { token: clientToken });
await call('POST', `/payments/mock/${fund3.data.reference}/confirm`);
await call('POST', `/transactions/${ref3}/submit`, { token: devToken, body: { milestoneIndex: 1, message: 'Job done' } });
await call('POST', `/transactions/${ref3}/approve`, { token: clientToken, body: { milestoneIndex: 1 } });

const noNote = await call('POST', `/admin/transactions/${ref3}/manual-release`, { token: adminToken, body: {} });
check('manual release without payment note rejected (400)', noNote.status === 400);

const manual = await call('POST', `/admin/transactions/${ref3}/manual-release`, {
  token: adminToken, body: { note: 'Bank transfer UT-12345' },
});
check('admin manual release → RELEASED', manual.status === 200 && manual.data.transaction.status === 'RELEASED');
const ledger3 = await call('GET', `/transactions/${ref3}/ledger`, { token: clientToken });
check('manual release recorded in ledger',
  ledger3.data.entries.some((e) => e.type === 'RELEASE' && e.meta?.manual === true));

const created4 = await call('POST', '/transactions', {
  token: clientToken,
  body: {
    type: 'service', creatorRole: 'buyer', title: 'Mark paid test', totalAmount: 5000,
    counterparty: { name: 'Jane Developer', email: 'dev@test.com' }, inspectionHours: 48,
  },
});
const ref4 = created4.data.transaction.ref;
await call('POST', `/transactions/${ref4}/accept`, { token: devToken });
const marked = await call('POST', `/admin/transactions/${ref4}/mark-paid`, { token: adminToken });
check('admin mark-paid → FUNDED', marked.status === 200 && marked.data.transaction.status === 'FUNDED');
const releasedBySeller = await call('POST', `/transactions/${ref4}/submit`, { token: devToken, body: { milestoneIndex: 1, message: 'Work submitted' } });
check('manually-funded transaction is fully usable (submit works)', releasedBySeller.status === 200);

console.log(`\n${failures === 0 ? '✅ ALL SMOKE TESTS PASSED' : `❌ ${failures} TEST(S) FAILED`}`);
server.close();
await mongoose.disconnect();
await mongod.stop();
process.exit(failures === 0 ? 0 : 1);
