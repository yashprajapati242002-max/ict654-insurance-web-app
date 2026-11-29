// Dates are shown the Australian way (29 Nov 2026) and money in Australian dollars.
export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' });
};

export const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '—';
  return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(amount);
};

export const formatNumber = (n) => new Intl.NumberFormat('en-AU').format(n || 0);

export const getDaysLeft = (endDate) => {
  const diff = new Date(endDate) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

export const getRenewalUrgency = (endDate) => {
  const days = getDaysLeft(endDate);
  if (days <= 7) return 'urgent';
  if (days <= 15) return 'soon';
  if (days <= 30) return 'upcoming';
  return 'normal';
};

export const POLICY_TYPE_LABELS = {
  health: 'Private Health',
  motor_2w: 'Motorcycle',
  motor_4w: 'Car',
  gcv: 'Truck & Commercial',
  pa: 'Personal Accident',
  life: 'Life & Trauma',
  term: 'Income Protection',
  other: 'Home, Business & Other',
};

export const POLICY_TYPE_ICONS = {
  health: '🏥',
  motor_2w: '🏍️',
  motor_4w: '🚗',
  gcv: '🚛',
  pa: '🛡️',
  life: '💚',
  term: '📋',
  other: '🏢',
};

// Australian insurers PolicyNest places business with
export const COMPANIES = [
  'Medibank Private', 'Bupa', 'HCF', 'HBF', 'nib', 'Australian Unity', 'GMHBA', 'CBHS Health', 'Teachers Health', 'Westfund',
  'AAMI', 'GIO', 'Suncorp Insurance', 'Vero', 'Bingle', 'Budget Direct', 'NRMA Insurance', 'CGU', 'QBE', 'Zurich', 'Chubb',
  'Hollard', 'Youi', 'RACV', 'RACQ', 'TAL', 'MLC Life', 'ClearView', 'Other',
];

export const PAYMENT_MODE_LABELS = {
  card: 'Card',
  bank_transfer: 'Bank transfer',
  bpay: 'BPAY',
  direct_debit: 'Direct debit',
  cash: 'Cash',
  cheque: 'Cheque',
};

export const ROLE_LABELS = {
  owner: 'Owner',
  manager: 'Manager',
  renewal_employee: 'Renewal Staff',
  collection_employee: 'Collection Staff',
  claim_employee: 'Claim Staff',
};

export const STATUS_COLORS = {
  active: 'badge-active',
  expired: 'badge-expired',
  renewed: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700',
  cancelled: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600',
};

/** Australian number for WhatsApp / tel links: 0412 345 678 -> 61412345678 */
export const toInternational = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('61')) return digits;
  if (digits.startsWith('0')) return `61${digits.slice(1)}`;
  return digits;
};

export const telLink = (phone) => `tel:${String(phone || '').replace(/[^\d+]/g, '')}`;

export const generateWhatsAppMessage = (customer, policy) => {
  const days = getDaysLeft(policy.endDate);
  const msg = `Hello ${customer.name},\n\nYour *${POLICY_TYPE_LABELS[policy.type]}* policy (No. ${policy.policyNumber}) with *${policy.company}* ${days >= 0 ? `ends in *${days} days*` : 'has ended'} on *${formatDate(policy.endDate)}*.\n\nReply to this message or call us to renew and stay covered.\n\nPolicyNest`;
  return `https://wa.me/${toInternational(customer.phone)}?text=${encodeURIComponent(msg)}`;
};

/** Download rows as an Excel file (built in the browser; nothing is uploaded). */
export const exportToExcel = async (data, filename) => {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Data');
  const cols = Object.keys(data[0] || {});
  ws.columns = cols.map((key) => ({ header: key, key, width: Math.max(12, key.length + 2) }));
  data.forEach((row) => ws.addRow(row));
  ws.getRow(1).font = { bold: true };
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
