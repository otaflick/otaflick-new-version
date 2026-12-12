import LegalPage, { Section } from '../../components/LegalPage';

export default function DisputePolicy() {
  return (
    <LegalPage title="Dispute Resolution Policy" updated="December 2026" metaTitle="Dispute Resolution Policy — Otaflick" metaDescription="How transaction disputes are opened, reviewed and resolved on Otaflick — evidence, locked funds, resolution outcomes and appeals.">
      <Section title="1. Purpose">
        <p>
          This policy explains how disputes between transaction parties are opened,
          reviewed and resolved on Otaflick. Our goal is a fair, fast and
          evidence-based process that protects both buyers and sellers.
        </p>
      </Section>

      <Section title="2. When to Open a Dispute">
        <p>Either party may open a dispute when:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>The seller fails to deliver as agreed or delivers materially different work.</li>
          <li>The buyer refuses to approve a conforming delivery without justification.</li>
          <li>A milestone payment, release or refund is being withheld contrary to the agreed terms.</li>
          <li>There is a disagreement about fees, amounts, deadlines or transaction terms.</li>
        </ul>
        <p>
          Disputes must be opened within <strong>14 days</strong> of the delivery
          submission or the event giving rise to the dispute, whichever is later.
        </p>
      </Section>

      <Section title="3. Opening a Dispute">
        <ul className="list-disc space-y-2 pl-5">
          <li>Open the dispute from the transaction page and state the reason clearly.</li>
          <li>Attach all relevant evidence: messages, files, delivery links, screenshots and records.</li>
          <li>Both parties then have an opportunity to respond and submit additional evidence within the platform.</li>
        </ul>
        <p>
          <strong>Important:</strong> while a dispute is open, the disputed funds are
          locked and cannot be released to either party.
        </p>
      </Section>

      <Section title="4. Review Process">
        <ol className="list-decimal space-y-2 pl-5">
          <li><strong>Intake (1 business day):</strong> our operations team acknowledges the dispute and confirms both parties' evidence windows.</li>
          <li><strong>Evidence review (3–5 business days):</strong> we review the transaction terms, payment records, messages, files and delivery proof against the agreed acceptance criteria.</li>
          <li><strong>Decision:</strong> we issue a written resolution — release to seller, refund to buyer, partial release, or other remedy consistent with the transaction terms.</li>
          <li><strong>Execution:</strong> funds are moved per the decision; both parties are notified with the reasoning.</li>
        </ol>
      </Section>

      <Section title="5. Resolution Outcomes">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Release to seller</strong> — when delivery meets the agreed terms and the buyer's objection is unfounded.</li>
          <li><strong>Refund to buyer</strong> — when the seller materially failed to deliver, or delivered work that does not meet the agreed acceptance criteria.</li>
          <li><strong>Partial release</strong> — for partially completed milestones or agreed partial remedies.</li>
          <li><strong>No action</strong> — where the dispute is frivolous, outside our jurisdiction, or unsupported by evidence.</li>
        </ul>
        <p>
          Platform fees already deducted are not refunded on resolution unless our
          team determines the fee itself was applied incorrectly.
        </p>
      </Section>

      <Section title="6. Bad-Faith Disputes">
        <p>
          Opening a dispute to harass a counterparty, extract concessions, or avoid
          legitimate payment may result in account restrictions, forfeiture of
          referral rewards, and — for repeated abuse — termination.
        </p>
      </Section>

      <Section title="7. Appeals">
        <p>
          Either party may appeal a resolution within <strong>7 days</strong> by
          replying to the resolution email with new evidence or identifying an error
          in the decision. Appeals are reviewed by a senior operator and are final
          within the platform.
        </p>
      </Section>

      <Section title="8. Escalation Beyond Otaflick">
        <p>
          Otaflick's dispute process is a private contractual remedy. It does not
          prevent either party from pursuing legal action in the courts of Edo
          State, Nigeria, or from reporting fraud to law enforcement. Funds subject
          to a court order will be held pending its outcome.
        </p>
      </Section>

      <Section title="9. Contact">
        <p>
          Questions about a dispute or this policy? Email{" "}
          <a href="mailto:support@otaflick.com.ng" className="font-semibold text-brand-600 hover:underline">support@otaflick.com.ng</a>{" "}
          or write to Otaflick Technologies Ltd., Plot 12, Residential Layout, Benin
          City, Edo State, Nigeria.
        </p>
      </Section>
    </LegalPage>
  );
}
