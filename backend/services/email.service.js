import 'dotenv/config';

// Mailtrap Email API — live sending. No SMTP needed.
const MAILTRAP_API_TOKEN = process.env.MAILTRAP_API_TOKEN || '';
const MAILTRAP_API_URL = 'https://send.api.mailtrap.io/api/send';
const FROM_EMAIL = process.env.SMTP_FROM_EMAIL || 'no-reply@otaflick.com.ng';
const FROM_NAME = process.env.SMTP_FROM_NAME || 'Otaflick';
const APP_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const ADMIN_URL = process.env.ADMIN_URL || 'http://localhost:5174';

function wrap(content) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:'Inter',system-ui,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;padding:32px 16px;">
<tr><td>
<div style="background:#1c1917;border-radius:16px 16px 0 0;padding:24px 32px;text-align:center;">
<span style="color:#fff;font-size:20px;font-weight:800;">Otaflick</span>
</div>
<div style="background:#fff;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;padding:32px;">${content}</div>
<p style="text-align:center;font-size:12px;color:#94a3b8;margin-top:24px;">Otaflick — Trade with confidence.</p>
</td></tr></table></body></html>`;
}

export async function sendEmail({ to, subject, html }) {
  if (!MAILTRAP_API_TOKEN) {
    console.log('[email] MAILTRAP_API_TOKEN not configured — skipping');
    return { skipped: true };
  }
  try {
    const res = await fetch(MAILTRAP_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MAILTRAP_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: { email: FROM_EMAIL, name: FROM_NAME },
        to: [{ email: to }],
        subject,
        html: wrap(html),
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Mailtrap API ${res.status}: ${detail.slice(0, 200)}`);
    }
    return { sent: true };
  } catch (err) {
    console.error(`[email] Failed to send "${subject}" to ${to}:`, err.message);
    return { error: err.message };
  }
}

// Invoice-style header used by all transactional emails
function invoiceHeader(ref, date) {
  return `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1c1917;padding-bottom:16px;margin-bottom:24px;">
    <div><span style="font-size:22px;font-weight:800;color:#1c1917;">Otaflick</span><br/><span style="font-size:11px;color:#94a3b8;">otaflick.com.ng</span></div>
    <div style="text-align:right;"><span style="font-size:13px;font-weight:700;color:#1c1917;">INVOICE</span><br/><span style="font-size:12px;color:#64748b;">Ref: ${ref}</span><br/><span style="font-size:12px;color:#64748b;">${date}</span></div></div>`;
}

function invoiceFooter() {
  return `<div style="margin-top:32px;padding-top:16px;border-top:1px solid #e2e8f0;text-align:center;"><p style="font-size:11px;color:#94a3b8;">Otaflick &mdash; Trade with confidence. This is an automated message; please do not reply.</p></div>`;
}

export async function notifyWelcome({ to, name }) {
  await sendEmail({
    to,
    subject: `Welcome to Otaflick, ${name}!`,
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">Welcome aboard</h2>
    <p style="color:#475569;line-height:1.6;">Hi ${name}, your Otaflick account has been created. You can now send and receive payments securely, protected by our dispute resolution system.</p>
    <a href="${APP_URL}" style="display:inline-block;background:#f97316;color:#fff;text-decoration:none;padding:12px 28px;border-radius:10px;font-weight:600;font-size:14px;">Get Started</a>`,
  });
}

export async function notifyTransactionCreated({ to, ref, title, counterpartyName, role, amount, platformFee }) {
  const link = `${APP_URL}/invite/${ref}`;
  const roleText = role === 'seller' ? 'You are the seller/provider.' : 'You are the buyer/client.';
  const total = (Number(amount) + Number(platformFee || 0)).toLocaleString('en-NG');
  await sendEmail({
    to,
    subject: `New transaction invitation: ${ref}`,
    html: `${invoiceHeader(ref, new Date().toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' }))}
    <h2 style="margin:0 0 8px;font-size:18px;color:#1c1917;">Transaction invitation</h2>
    <p style="color:#475569;line-height:1.6;">${counterpartyName} created a transaction with you.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
    <tr style="background:#f8fafc;"><td style="padding:10px 12px;font-size:13px;color:#64748b;border:1px solid #e2e8f0;">Title</td><td style="padding:10px 12px;font-size:13px;color:#1c1917;border:1px solid #e2e8f0;"><strong>${title}</strong></td></tr>
    <tr><td style="padding:10px 12px;font-size:13px;color:#64748b;border:1px solid #e2e8f0;">Role</td><td style="padding:10px 12px;font-size:13px;color:#1c1917;border:1px solid #e2e8f0;">${roleText}</td></tr>
    <tr style="background:#f8fafc;"><td style="padding:10px 12px;font-size:13px;color:#64748b;border:1px solid #e2e8f0;">Amount</td><td style="padding:10px 12px;font-size:13px;color:#1c1917;border:1px solid #e2e8f0;">₦${Number(amount).toLocaleString('en-NG')}</td></tr>
    <tr><td style="padding:10px 12px;font-size:13px;color:#64748b;border:1px solid #e2e8f0;">Platform fee</td><td style="padding:10px 12px;font-size:13px;color:#1c1917;border:1px solid #e2e8f0;">₦${Number(platformFee || 0).toLocaleString('en-NG')}</td></tr>
    <tr style="background:#1c1917;color:#fff;"><td style="padding:10px 12px;font-size:13px;border:1px solid #1c1917;"><strong>Total</strong></td><td style="padding:10px 12px;font-size:13px;border:1px solid #1c1917;"><strong>₦${total}</strong></td></tr>
    </table>
    <a href="${link}" style="display:inline-block;background:#f97316;color:#fff;text-decoration:none;padding:12px 28px;border-radius:10px;font-weight:600;font-size:14px;">Review & Accept</a>
    ${invoiceFooter()}`,
  });
}

export async function notifyTransactionFunded({ to, ref, title, amount }) {
  await sendEmail({
    to,
    subject: `Transaction funded: ${ref}`,
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">Transaction funded</h2>
    <p style="color:#475569;line-height:1.6;">This transaction has been funded and is now in progress.</p>
    <div style="background:#f1f5f9;border-radius:12px;padding:16px;margin:16px 0;">
    <p style="margin:0;font-size:14px;color:#1c1917;"><strong>${title}</strong></p>
    <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Ref: ${ref} &middot; Amount: ₦${Number(amount).toLocaleString()}</p></div>`,
  });
}

export async function notifyDisputeOpened({ to, ref, title, reason }) {
  await sendEmail({
    to,
    subject: `Dispute opened: ${ref}`,
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">Dispute opened</h2>
    <p style="color:#475569;line-height:1.6;">A dispute has been opened on this transaction.</p>
    <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:16px;margin:16px 0;">
    <p style="margin:0;font-size:14px;color:#1c1917;"><strong>${title}</strong></p>
    <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Ref: ${ref}</p>
    <p style="margin:4px 0 0;font-size:13px;color:#dc2626;">Reason: ${reason}</p></div>
    <p style="color:#475569;font-size:13px;">An Otaflick admin will review and resolve it.</p>`,
  });
}

export async function notifyDisputeResolved({ to, ref, title, resolution }) {
  await sendEmail({
    to,
    subject: `Dispute resolved: ${ref}`,
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">Dispute resolved</h2>
    <p style="color:#475569;line-height:1.6;">The dispute on this transaction has been resolved.</p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px;margin:16px 0;">
    <p style="margin:0;font-size:14px;color:#1c1917;"><strong>${title}</strong></p>
    <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Ref: ${ref}</p>
    <p style="margin:4px 0 0;font-size:13px;color:#16a34a;">Resolution: ${resolution}</p></div>`,
  });
}

export async function notifyAdminDispute({ ref, title, reason }) {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) return;
  await sendEmail({
    to: adminEmail,
    subject: `[Admin] Dispute: ${ref}`,
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">New dispute requires review</h2>
    <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:16px;margin:16px 0;">
    <p style="margin:0;font-size:14px;color:#1c1917;"><strong>${title}</strong></p>
    <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Ref: ${ref}</p>
    <p style="margin:4px 0 0;font-size:13px;color:#dc2626;">Reason: ${reason}</p></div>
    <a href="${ADMIN_URL}/admin/disputes" style="display:inline-block;background:#1c1917;color:#fff;text-decoration:none;padding:12px 28px;border-radius:10px;font-weight:600;font-size:14px;">Review in Admin</a>`,
  });
}

export async function notifyVerifyEmail({ to, token }) {
  const link = `${APP_URL}/verify-email/${token}`;
  await sendEmail({
    to,
    subject: 'Verify your Otaflick email',
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">Verify your email</h2>
    <p style="color:#475569;line-height:1.6;">Confirm your email address to unlock higher transaction limits.</p>
    <a href="${link}" style="display:inline-block;background:#f97316;color:#fff;text-decoration:none;padding:12px 28px;border-radius:10px;font-weight:600;font-size:14px;">Verify Email</a>
    <p style="color:#94a3b8;font-size:12px;margin-top:16px;">Or use this token: ${token}</p>`,
  });
}

export async function notifyVerifyPhone({ to, code }) {
  await sendEmail({
    to,
    subject: `Otaflick verification code: ${code}`,
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">Phone verification</h2>
    <p style="color:#475569;line-height:1.6;">Your verification code is:</p>
    <p style="font-size:28px;font-weight:800;letter-spacing:6px;color:#1c1917;margin:16px 0;">${code}</p>
    <p style="color:#94a3b8;font-size:12px;">Enter this code on your profile page.</p>`,
  });
}

export async function notifyPayoutReleased({ to, ref, title, amount, note }) {
  await sendEmail({
    to,
    subject: `Funds released: ${ref}`,
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">Funds released</h2>
    <p style="color:#475569;line-height:1.6;">After review, the Otaflick team has released the funds for this transaction to the seller.</p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px;margin:16px 0;">
    <p style="margin:0;font-size:14px;color:#1c1917;"><strong>${title}</strong></p>
    <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Ref: ${ref}</p>
    <p style="margin:4px 0 0;font-size:13px;color:#16a34a;">Amount: ₦${Number(amount || 0).toLocaleString('en-NG')}</p>
    ${note ? `<p style="margin:4px 0 0;font-size:13px;color:#64748b;">Payment reference: ${note}</p>` : ''}</div>`,
  });
}

const KIND_LABELS = {
  EVIDENCE_REQUEST: 'More evidence requested',
  QUESTION: 'Question from Otaflick',
  DECISION: 'Decision',
};

export async function notifyDisputeMessage({ to, ref, title, fromName, kind, message }) {
  await sendEmail({
    to,
    subject: `[Otaflick] ${KIND_LABELS[kind] || 'Dispute update'}: ${ref}`,
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">${KIND_LABELS[kind] || 'Dispute update'}</h2>
    <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:16px;margin:16px 0;">
    <p style="margin:0;font-size:14px;color:#1c1917;"><strong>${title}</strong></p>
    <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Ref: ${ref}</p></div>
    <p style="color:#475569;line-height:1.6;">${fromName} (Otaflick resolution team):</p>
    <p style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;color:#1c1917;">${message}</p>
    <p style="color:#94a3b8;font-size:12px;margin-top:16px;">Open the transaction in your Otaflick workspace to respond.</p>`,
  });
}

export async function notifyCourtEscalation({ to, ref, title, appealedByName, feePerParty }) {
  await sendEmail({
    to,
    subject: `[Otaflick] Dispute escalated to online court: ${ref}`,
    html: `<h2 style="margin:0 0 16px;font-size:18px;color:#1c1917;">Dispute escalated to online court</h2>
    <p style="color:#475569;line-height:1.6;">${appealedByName} has disputed the resolution and escalated this transaction to the Otaflick online court.</p>
    <div style="background:#fef9c3;border:1px solid #fde047;border-radius:12px;padding:16px;margin:16px 0;">
    <p style="margin:0;font-size:14px;color:#1c1917;"><strong>${title}</strong></p>
    <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Ref: ${ref}</p>
    <p style="margin:4px 0 0;font-size:13px;color:#a16207;">Court fee (each party): ₦${Number(feePerParty || 0).toLocaleString('en-NG')}</p></div>
    <p style="color:#475569;line-height:1.6;">Both parties must pay the court fee before the hearing. The online court's binding decision will be implemented by Otaflick.</p>`,
  });
}
