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
