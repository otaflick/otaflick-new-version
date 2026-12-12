import LegalPage, { Section } from '../../components/LegalPage';

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="December 2026" metaTitle="Privacy Policy — Otaflick" metaDescription="How Otaflick collects, uses and protects your personal data on its Nigerian escrow platform — account data, transactions, payments and your rights.">
      <Section title="1. Who We Are">
        <p>
          Otaflick Technologies Ltd. ("Otaflick", "we", "us") operates the Otaflick
          transaction protection platform from our head office in Benin City, Edo
          State, Nigeria. This policy explains what personal data we collect, why we
          collect it, how we use and protect it, and the rights you have over it.
        </p>
      </Section>

      <Section title="2. Information We Collect">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Account data:</strong> name, email address, phone number, password (stored only as a bcrypt hash).</li>
          <li><strong>Identity data:</strong> government-issued ID details when you complete verification.</li>
          <li><strong>Transaction data:</strong> transaction descriptions, amounts, milestones, parties, messages, files and delivery records.</li>
          <li><strong>Payment data:</strong> payment references and status from our payment partners. We never store full card numbers or bank account credentials.</li>
          <li><strong>Usage data:</strong> device, browser, IP address and activity logs needed for security and audit purposes.</li>
          <li><strong>Referral data:</strong> referral codes and the rewards associated with them.</li>
        </ul>
      </Section>

      <Section title="3. How We Use Your Information">
        <ul className="list-disc space-y-2 pl-5">
          <li>To create and manage your account and authenticate you.</li>
          <li>To create, fund, inspect and settle transactions between parties.</li>
          <li>To process payments and calculate platform fees.</li>
          <li>To award referral rewards and process wallet payouts.</li>
          <li>To resolve disputes, enforce our Terms, and prevent fraud.</li>
          <li>To send service messages (receipts, status updates, security alerts). Marketing emails are optional and can be opted out at any time.</li>
          <li>To meet legal, tax, audit and regulatory obligations under Nigerian law.</li>
        </ul>
      </Section>

      <Section title="4. Legal Bases">
        <p>
          We process personal data because it is necessary to perform our contract
          with you (providing the service), to comply with legal obligations, to
          protect our legitimate interests (fraud prevention, security, audit trails),
          and — where required — with your consent.
        </p>
      </Section>

      <Section title="5. Who We Share Data With">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Payment provider</strong> (Paystack) — to process transactions you initiate.</li>
          <li><strong>Transaction counterparty</strong> — the other party to your transaction sees the information needed to complete the deal.</li>
          <li><strong>Service providers</strong> — hosting, email delivery and analytics providers bound by confidentiality.</li>
          <li><strong>Authorities</strong> — where required by Nigerian law, court order or regulatory request.</li>
        </ul>
        <p>We do not sell your personal data.</p>
      </Section>

      <Section title="6. Data Retention">
        <p>
          We retain account and transaction records for as long as your account is
          active and for up to seven (7) years afterwards to satisfy financial
          record-keeping and dispute-resolution obligations. Audit logs and ledger
          entries are retained as part of our immutable financial records.
        </p>
      </Section>

      <Section title="7. Security">
        <p>
          We protect your data with encryption in transit, hashed credentials,
          role-based access controls, rate limiting, signature-verified payment
          webhooks, and immutable audit logging. No system is perfectly secure;
          notify us immediately at <a href="mailto:support@otaflick.com.ng" className="font-semibold text-brand-600 hover:underline">support@otaflick.com.ng</a> if you suspect unauthorised access.
        </p>
      </Section>

      <Section title="8. Your Rights">
        <ul className="list-disc space-y-2 pl-5">
          <li>Access the personal data we hold about you.</li>
          <li>Request correction of inaccurate data.</li>
          <li>Request deletion of your account and personal data, subject to legal retention requirements.</li>
          <li>Object to or restrict certain processing.</li>
          <li>Withdraw consent where processing is based on consent.</li>
        </ul>
        <p>
          To exercise any right, email <a href="mailto:support@otaflick.com.ng" className="font-semibold text-brand-600 hover:underline">support@otaflick.com.ng</a>.
          We respond within 30 days.
        </p>
      </Section>

      <Section title="9. Cookies">
        <p>
          We use essential cookies for authentication and session security, and
          limited analytics cookies to understand how the platform is used. You can
          disable non-essential cookies through your browser, though some features
          may not work correctly.
        </p>
      </Section>

      <Section title="10. International Transfers">
        <p>
          Our infrastructure may process data outside Nigeria. Where this happens,
          we ensure appropriate safeguards are in place consistent with the Nigeria
          Data Protection Act 2023 and applicable regulations.
        </p>
      </Section>

      <Section title="11. Children">
        <p>
          Otaflick is not directed at persons under 18. We do not knowingly collect
          data from minors. If you believe a minor has created an account, contact
          us and we will remove it.
        </p>
      </Section>

      <Section title="12. Changes &amp; Contact">
        <p>
          We may update this policy from time to time; the "Last updated" date above
          reflects the current version. For privacy questions or requests, contact
          Otaflick Technologies Ltd., Plot 12, Residential Layout, Benin City, Edo
          State, Nigeria, or email <a href="mailto:support@otaflick.com.ng" className="font-semibold text-brand-600 hover:underline">support@otaflick.com.ng</a>.
        </p>
      </Section>
    </LegalPage>
  );
}
