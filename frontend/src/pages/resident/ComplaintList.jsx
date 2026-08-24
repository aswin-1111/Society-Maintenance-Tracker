import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../../api/client';
import { formatDate, label } from '../../constants';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../../components/Badges';

export default function ComplaintList() {
  const [complaints, setComplaints] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client
      .get('/complaints/mine')
      .then((res) => setComplaints(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load complaints'));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Complaints</h1>
          <p>Track the status and history of everything you've raised.</p>
        </div>
        <Link to="/complaints/new" className="btn btn-primary">Raise Complaint</Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {complaints === null && !error && <div className="empty-state">Loading…</div>}

      {complaints?.length === 0 && (
        <div className="empty-state">
          You haven't raised any complaints yet. <Link to="/complaints/new">Raise your first one</Link>.
        </div>
      )}

      {complaints?.map((c) => (
        <Link to={`/complaints/${c.id}`} key={c.id} className="card complaint-item" style={{ display: 'flex' }}>
          {c.photoUrl && <img src={c.photoUrl} alt="" className="complaint-thumb" />}
          <div className="complaint-main">
            <div className="complaint-top">
              <span className="cid">#{c.id}</span>
              <strong>{label(c.category)}</strong>
              <StatusBadge status={c.status} />
              <PriorityBadge priority={c.priority} />
              {c.isOverdue && <OverdueBadge />}
            </div>
            <p className="complaint-desc">{c.description}</p>
            <div className="complaint-meta">Raised {formatDate(c.createdAt)} · {c.history.length} update{c.history.length === 1 ? '' : 's'}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
