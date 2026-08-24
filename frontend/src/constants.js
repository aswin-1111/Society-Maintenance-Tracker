export const CATEGORIES = ['PLUMBING', 'ELECTRICAL', 'CLEANING', 'SECURITY', 'PARKING', 'LIFT', 'NOISE', 'OTHER'];
export const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];
export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

export function label(value) {
  if (!value) return '';
  return value
    .toLowerCase()
    .split('_')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

export function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
