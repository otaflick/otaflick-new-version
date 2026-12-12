import LegalPage, { Section } from '../../components/LegalPage';

export default function Terms() {
  return (
    <LegalPage title="Terms of Service" updated="December 2026" metaTitle="Terms of Service — Otaflick Escrow" metaDescription="The terms governing use of Otaflick, the Nigerian escrow and transaction-protection platform. Covers accounts, transactions, fees, disputes and Nigerian law.">
      <Section title="1. About Otaflick">
        <p>
          Otaflick Technologies Ltd. ("Otaflick", "we", "us") is a transaction protection
          platform headquartered in Benin City, Edo State, Nigeria. We provide a
          structured escrow-style workflow that helps buyers and sellers agree on terms,
          secure payment, deliver work, inspect results and release funds — without
          either party having to trust the other blindly.
        </p>
        <p>
          By creating an account or using the platform, you agree to these Terms of
          Service. If you do not agree, do not use Otaflick.
        </p>
      </Section>

      <Section title="2. What Otaflick Is — and Is Not">
        <p>
          <strong>Otaflick is a transaction facilitation platform.</strong> We are not a
          bank, a money transmitter licensed under the CBN's standalone switching or
          payment service provider regime, an escrow agent in the strict legal sense,
          or a party to the underlying agreement between you and your counterparty.
          We do not guarantee that a transaction will be completed, that a counterparty
          will perform, or that any dispute will be resolved in your favour.
        </p>
        <p>
          Funds you pay are held within our platform's payment infrastructure pending
          verification and release according to the transaction's milestones and
          inspection rules. Your ability to withdraw funds is subject to the rules
          described in these Terms.
        </p>
      </Section>

      <Section title="3. Accounts">
        <ul className="list-disc space-y-2 pl-5">
          <li>You must provide accurate registration information and keep it current.</li>
          <li>You are responsible for all activity under your account and for keeping your password confidential.</li>
          <li>Identity verification may be required to unlock higher transaction limits or payout access.</li>
          <li>We may suspend or terminate accounts that violate these Terms, engage in fraud, or create risk for other users.</li>
        </ul>
      </Section>

      <Section title="4. Transactions">
        <ul className="list-disc space-y-2 pl-5">
          <li>Each transaction has defined parties, an amount, milestones, deadlines and payment terms agreed between the parties.</li>
          <li>Only one transaction per deal is permitted. Creating multiple transactions for the same agreement to circumvent fees or limits is prohibited.</li>
          <li>The platform fee (5% on FREE, 3% capped at ₦4,500 per transaction on PRO) is deducted at funding. Subscription fees are non-refundable except where required by law.</li>
          <li>Payments are processed by our payment partner, Paystack. Your use of their service is also subject to their terms.</li>
          <li>You must not use Otaflick for illegal goods, services, gambling, money laundering, sanctioned transactions, or any activity prohibited by Nigerian law or our Acceptable Use rules.</li>
        </ul>
      </Section>

      <Section title="5. Referrals &amp; Rewards">
        <p>
          Users may share their personal referral code. When a referred user completes
          their first paid PRO subscription, the referrer earns a reward equal to
          40% of that subscription amount, credited to their Otaflick wallet. Rewards
          are subject to the same withdrawal and verification rules as other wallet
          balances. Self-referrals, fake accounts and referral fraud will result in
          forfeiture of rewards and possible account termination.
        </p>
      </Section>

      <Section title="6. Disputes">
        <p>
          If a disagreement arises, either party may open a dispute through the
          platform. Disputes are reviewed by our operations team under the procedure
          set out in our <a href="/dispute-policy" className="font-semibold text-brand-600 hover:underline">Dispute Resolution Policy</a>.
          While a dispute is open, the disputed funds remain held and cannot be
          released to either party until resolution.
        </p>
      </Section>

      <Section title="7. Fees &amp; Charges">
        <ul className="list-disc space-y-2 pl-5">
          <li>FREE plan: 5% platform fee per transaction, deducted when funds are received.</li>
          <li>PRO plan: 3% platform fee per transaction, capped at ₦4,500, deducted when funds are received.</li>
          <li>PRO subscriptions: ₦1,000 (1 month), ₦4,000 (6 months), ₦7,000 (12 months). Subscription periods begin on successful payment and extend any remaining PRO time.</li>
          <li>Payment processing charges imposed by our providers may apply.</li>
        </ul>
      </Section>

      <Section title="8. Acceptable Use">
        <p>You agree not to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Use the platform for fraudulent, deceptive or unlawful transactions.</li>
          <li>Attempt to manipulate escrow release, dispute outcomes, referral rewards or fee calculations.</li>
          <li>Circumvent rate limits, access controls or verification requirements.</li>
          <li>Scrape, reverse-engineer or interfere with the platform's operation.</li>
        </ul>
      </Section>

      <Section title="9. Intellectual Property">
        <p>
          The Otaflick name, logo, platform design and software are the property of
          Otaflick Technologies Ltd. You retain ownership of the content you upload
          (agreements, files, messages) and grant us a licence to host and process it
          solely to operate the service.
        </p>
      </Section>

      <Section title="10. Limitation of Liability">
        <p>
          To the maximum extent permitted by Nigerian law, Otaflick's total liability
          arising from your use of the platform is limited to the platform fees you
          paid in the twelve months preceding the claim. We are not liable for
          indirect, consequential or punitive damages, or for losses caused by
          counterparty conduct, payment provider outages, or events beyond our
          reasonable control.
        </p>
      </Section>

      <Section title="11. Governing Law &amp; Jurisdiction">
        <p>
          These Terms are governed by the laws of the Federal Republic of Nigeria.
          Disputes between you and Otaflick are subject to the exclusive jurisdiction
          of the courts of Edo State, Nigeria, with Benin City as the venue.
        </p>
      </Section>

      <Section title="12. Changes &amp; Contact">
        <p>
          We may update these Terms from time to time. Material changes will be
          notified through the platform or by email. Continued use after changes take
          effect constitutes acceptance.
        </p>
        <p>
          Questions? Contact us at <a href="mailto:support@otaflick.com.ng" className="font-semibold text-brand-600 hover:underline">support@otaflick.com.ng</a> or write to Otaflick Technologies Ltd., Plot 12, Residential Layout, Benin City, Edo State, Nigeria.
        </p>
      </Section>
    </LegalPage>
  );
}
