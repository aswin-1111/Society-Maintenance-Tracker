import { label } from '../constants';

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{label(status)}</span>;
}

export function PriorityBadge({ priority }) {
  return <span className={`badge badge-${priority}`}>{label(priority)} priority</span>;
}

export function OverdueBadge() {
  return <span className="badge badge-overdue">Overdue</span>;
}
