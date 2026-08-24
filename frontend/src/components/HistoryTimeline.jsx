import { formatDate, label } from '../constants';
import { StatusBadge } from './Badges';

export default function HistoryTimeline({ history }) {
  if (!history?.length) return null;
  return (
    <div className="history-timeline">
      {history.map((h) => (
        <div className="history-item" key={h.id}>
          <div className="h-top">
            <StatusBadge status={h.status} />
            <span className="h-meta">by {h.actor?.name || 'Unknown'} ({label(h.actor?.role || '')})</span>
          </div>
          <div className="h-meta">{formatDate(h.timestamp)}</div>
          {h.note && <div className="h-note">"{h.note}"</div>}
        </div>
      ))}
    </div>
  );
}
