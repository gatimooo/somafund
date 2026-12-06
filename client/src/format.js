export const FUND_TYPES = {
  STIPEND: 'Stipend',
  EXAM_FEE: 'Exam fee',
  DEVICE_LOAN: 'Device loan',
  LAB_ACCESS: 'Lab access',
};

const money = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 });
export const kes = (n) => money.format(n);

const dateFmt = new Intl.DateTimeFormat('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });
export const formatDate = (iso) => dateFmt.format(new Date(iso));

export function closesIn(iso) {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return 'closed';
  if (days === 0) return 'closes today';
  if (days === 1) return 'closes tomorrow';
  return `${days} days left`;
}

export const isMoneyType = (type) => type === 'STIPEND' || type === 'EXAM_FEE';
export const isOpenFund = (f) => f.isOpen && new Date(f.deadline).getTime() > Date.now();

const dateTimeFmt = new Intl.DateTimeFormat('en-KE', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const formatDateTime = (iso) => dateTimeFmt.format(new Date(iso));

export const STATUS_LABELS = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  DISBURSED: 'Paid out',
  CANCELLED: 'Cancelled',
};

// Loans and lab access involve no cash, so "paid out" would be the wrong words.
export function statusLabel(status, fundType) {
  if (status === 'DISBURSED' && !isMoneyType(fundType)) return 'Ready to collect';
  return STATUS_LABELS[status];
}

export const STATUS_HELP = {
  SUBMITTED: 'Your application is in the queue. A fund officer will pick it up soon.',
  UNDER_REVIEW: 'A fund officer is reading your application now.',
  APPROVED: 'Your application was approved. The next step is the payout or hand-over.',
  REJECTED: 'Your application was not approved. The note below explains why.',
  DISBURSED: 'Done. The support has been paid out or handed over.',
  CANCELLED: 'You cancelled this application.',
};
