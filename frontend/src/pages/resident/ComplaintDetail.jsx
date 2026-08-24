import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import client from '../../api/client';
import { formatDate, label } from '../../constants';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../../components/Badges';
import HistoryTimeline from '../../components/HistoryTimeline';

export default function ComplaintDetail() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client
      .get(`/complaints/${id}`)
      .then((res) => setComplaint(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load complaint'));
  }, [id]);

  if (error) return <div className="error-banner">{error}</div>;
  if (!complaint) return <div className="empty-state">Loading…</div>;

  return (
    <div>
      <p><Link to="/complaints">&larr; Back to my complaints</Link></p>
      <div className="page-header">
        <div>
          <h1>Complaint #{complaint.id} · {label(complaint.category)}</h1>
          <p>Raised {formatDate(complaint.createdAt)}</p>
        </div>
      </div>

      <div className="card">
        <div className="complaint-top">
          <StatusBadge status={complaint.status} />
          <PriorityBadge priority={complaint.priority} />
          {complaint.isOverdue && <OverdueBadge />}
        </div>
        <p className="complaint-desc">{complaint.description}</p>
        {complaint.photoUrl && (
          <img src={complaint.photoUrl} alt="Complaint" style={{ maxWidth: 320, borderRadius: 8, marginTop: 10 }} />
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Status History</h3>
        <HistoryTimeline history={complaint.history} />
      </div>
    </div>
  );
}
