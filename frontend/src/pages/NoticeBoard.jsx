import { useEffect, useState } from 'react';
import client from '../api/client';
import { formatDate } from '../constants';

export default function NoticeBoard() {
  const [notices, setNotices] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client
      .get('/notices')
      .then((res) => setNotices(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load notices'));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Notice Board</h1>
          <p>Important notices are pinned to the top.</p>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {notices?.length === 0 && <div className="empty-state">No notices posted yet.</div>}

      {notices?.map((n) => (
        <div key={n.id} className={`card notice-card ${n.important ? 'important' : ''}`}>
          <div className="notice-title-row">
            {n.important && <span className="badge badge-important">📌 Important</span>}
            <h3>{n.title}</h3>
          </div>
          <div className="notice-meta">Posted by {n.author?.name} · {formatDate(n.createdAt)}</div>
          <div className="notice-content">{n.content}</div>
        </div>
      ))}
    </div>
  );
}
