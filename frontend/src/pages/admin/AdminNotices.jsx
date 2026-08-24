import { useEffect, useState } from 'react';
import client from '../../api/client';
import { formatDate } from '../../constants';

export default function AdminNotices() {
  const [notices, setNotices] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [important, setImportant] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  function load() {
    client.get('/notices').then((res) => setNotices(res.data));
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await client.post('/notices', { title, content, important });
      setTitle('');
      setContent('');
      setImportant(false);
      setSuccess(important ? 'Notice posted and residents notified by email.' : 'Notice posted.');
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to post notice');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Notice Board</h1>
          <p>Important notices are pinned and emailed to every resident.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 520 }}>
        <h3 style={{ marginTop: 0 }}>Post a Notice</h3>
        {error && <div className="error-banner">{error}</div>}
        {success && <div className="success-banner">{success}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Content</label>
            <textarea required value={content} onChange={(e) => setContent(e.target.value)} />
          </div>
          <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" id="important" checked={important} onChange={(e) => setImportant(e.target.checked)} style={{ width: 'auto' }} />
            <label htmlFor="important" style={{ margin: 0 }}>Mark as important (pins it + emails all residents)</label>
          </div>
          <button className="btn btn-primary" disabled={busy} type="submit">{busy ? 'Posting…' : 'Post Notice'}</button>
        </form>
      </div>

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
