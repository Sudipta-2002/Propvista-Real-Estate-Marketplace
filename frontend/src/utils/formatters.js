export const SELLER_ROLES = [
  'Individual Owner',
  'Individual Agent',
  'Agency',
  'Channel Partner',
  'Builder',
];

export const ALL_ROLES = ['Super Admin', 'Admin', ...SELLER_ROLES, 'Buyer'];

export const VISIT_TIME_SLOTS = [
  '10:00 AM - 11:00 AM',
  '11:30 AM - 12:30 PM',
  '02:00 PM - 03:00 PM',
  '04:00 PM - 05:00 PM',
  '05:30 PM - 06:30 PM',
];

export const LEAD_STAGES = [
  'New',
  'Contacted',
  'Visit Scheduled',
  'Negotiation',
  'Closed',
];

export const formatPrice = (price, listingType = 'Sale') => {
  const num = Number(price || 0);
  if (listingType === 'Rent') {
    return `₹${num.toLocaleString('en-IN')}/mo`;
  }
  if (num >= 10000000) {
    return `₹${(num / 10000000).toFixed(2)} Cr`;
  }
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(2)} L`;
  }
  return `₹${num.toLocaleString('en-IN')}`;
};

export const getRoleBadgeClass = (role) => {
  const map = {
    'Super Admin': 'bg-purple-100 text-purple-800 border-purple-200',
    Admin: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    Builder: 'bg-amber-100 text-amber-800 border-amber-200',
    Agency: 'bg-sky-100 text-sky-800 border-sky-200',
    'Channel Partner': 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
    'Individual Agent': 'bg-teal-100 text-teal-800 border-teal-200',
    'Individual Owner': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Buyer: 'bg-rose-100 text-rose-800 border-rose-200',
  };
  return map[role] || 'bg-slate-100 text-slate-700 border-slate-200';
};

export const getStatusBadgeClass = (status) => {
  const map = {
    Approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Pending: 'bg-amber-100 text-amber-800 border-amber-200',
    Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
    Requested: 'bg-amber-100 text-amber-800 border-amber-200',
    Confirmed: 'bg-sky-100 text-sky-800 border-sky-200',
    Completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
    New: 'bg-sky-100 text-sky-800 border-sky-200',
    Contacted: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    'Visit Scheduled': 'bg-purple-100 text-purple-800 border-purple-200',
    Negotiation: 'bg-amber-100 text-amber-800 border-amber-200',
    Closed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'In Progress': 'bg-indigo-100 text-indigo-800 border-indigo-200',
    Resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  };
  return map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
};
