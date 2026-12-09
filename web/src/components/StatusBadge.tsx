// Semantic status styles. Color is never the only signal — every badge
// includes a text label (and icon where useful).
const STYLES = {
  // Neutral
  DRAFT: 'bg-slate-100 text-slate-600 ring-slate-200',
  PENDING: 'bg-slate-100 text-slate-600 ring-slate-200',
  DECLINED: 'bg-slate-100 text-slate-600 ring-slate-200',
  REFUNDED: 'bg-slate-100 text-slate-700 ring-slate-200',
  // Attention
  AWAITING_FUNDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  SUBMITTED: 'bg-amber-50 text-amber-700 ring-amber-200',
  AWAITING_APPROVAL: 'bg-amber-50 text-amber-700 ring-amber-200',
  RELEASE_PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  EVIDENCE_COLLECTION: 'bg-amber-50 text-amber-700 ring-amber-200',
  // Positive
  FUNDED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  RELEASED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  // Informational
  IN_PROGRESS: 'bg-blue-50 text-blue-700 ring-blue-200',
  ACCEPTED: 'bg-blue-50 text-blue-700 ring-blue-200',
  INVITED: 'bg-blue-50 text-blue-700 ring-blue-200',
  INSPECTION: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  // Warning
  DISPUTED: 'bg-orange-50 text-orange-700 ring-orange-200',
  OPENED: 'bg-orange-50 text-orange-700 ring-orange-200',
  UNDER_REVIEW: 'bg-orange-50 text-orange-700 ring-orange-200',
  RESOLUTION: 'bg-orange-50 text-orange-700 ring-orange-200',
};

const LABELS = {
  AWAITING_FUNDING: 'Awaiting Funding',
  IN_PROGRESS: 'In Progress',
  RELEASE_PENDING: 'Release Pending',
  UNDER_REVIEW: 'Under Review',
};

export default function StatusBadge({ status, className = '' }) {
  const style = STYLES[status] || 'bg-slate-100 text-slate-600 ring-slate-200';
  const label = LABELS[status] || status.replaceAll('_', ' ');
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style} ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}
