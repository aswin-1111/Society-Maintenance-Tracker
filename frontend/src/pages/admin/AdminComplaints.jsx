import { useEffect, useState, useCallback } from 'react';
import client from '../../api/client';
import { CATEGORIES, STATUSES, PRIORITIES, formatDate, label } from '../../constants';
import { StatusBadge, PriorityBadge, OverdueBadge } from '../../components/Badges';
import HistoryTimeline from '../../components/HistoryTimeline';
import StatusUpdateModal from '../../components/StatusUpdateModal';

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ category: '', status: '', dateFrom: '', dateTo: '' });
  const [expandedId, setExpandedId] = useState(null);
  const [statusModalFor, setStatusModalFor] = useState(null);

  const load = useCallback(() => {
    const params = {};
    if (filters.category) params.category = filters.category;
    if (filters.status) params.status = filters.status;
    if (filters.dateFrom) params.dateFrom = filters.dateFrom;
    if (filters.dateTo) params.dateTo = filters.dateTo;

    client
      .get('/complaints', { params })
      .then((res) => setComplaints(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load complaints'));
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  async function handlePriorityChange(complaint, priority) {
    await client.patch(`/complaints/${complaint.id}/priority`, { priority });
    load();
  }

  async function handleStatusSubmit(complaint, status, note) {
    await client.patch(`/complaints/${complaint.id}/status`, { status, note });
    load();
  }

  function updateFilter(field, value) {
    setFilters((f) => ({ ...f, [field]: value }));
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>All Complaints</h1>
          <p>Overdue complaints surface first, then sorted by priority.</p>
        </div>
      </div>

      <div className="filters-bar card">
        <div className="form-group">
          <label>Category</label>
          <select value={filters.category} onChange={(e) => updateFilter('category', e.target.value)}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Status</label>
          <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>From date</label>
          <input type="date" value={filters.dateFrom} onChange={(e) => updateFilter('dateFrom', e.target.value)} />
        </div>
        <div className="form-group">
          <label>To date</label>
          <input type="date" value={filters.dateTo} onChange={(e) => updateFilter('dateTo', e.target.value)} />
        </div>
        <button className="btn btn-ghost" onClick={() => setFilters({ category: '', status: '', dateFrom: '', dateTo: '' })}>
          Clear filters
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {complaints?.length === 0 && <div className="empty-state">No complaints match these filters.</div>}

      {complaints?.map((c) => (
        <div className="card" key={c.id}>
          <div className="complaint-item">
            {c.photoUrl && <img src={c.photoUrl} alt="" className="complaint-thumb" />}
            <div className="complaint-main">
              <div className="complaint-top">
                <span className="cid">#{c.id}</span>
                <strong>{label(c.category)}</strong>
                <StatusBadge status={c.status} />
                {c.isOverdue && <OverdueBadge />}
              </div>
              <p className="complaint-desc">{c.description}</p>
              <div className="complaint-meta">
                {c.resident?.name} ({c.resident?.flatNumber || 'no flat set'}) · Raised {formatDate(c.createdAt)} · {c.daysOpen} day{c.daysOpen === 1 ? '' : 's'} open
              </div>

              <div className="complaint-overdue-row">
                <select value={c.priority} onChange={(e) => handlePriorityChange(c, e.target.value)} disabled={c.status === 'RESOLVED'}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{label(p)} priority</option>)}
                </select>

                {c.status !== 'RESOLVED' && (
                  <button className="btn btn-primary btn-sm" onClick={() => setStatusModalFor(c)}>Update status</button>
                )}

                <button className="btn btn-ghost btn-sm" onClick={() => setExpandedId(expandedId === c.id ? null : c.id)}>
                  {expandedId === c.id ? 'Hide history' : 'View history'}
                </button>
              </div>

              {expandedId === c.id && <HistoryTimeline history={c.history} />}
            </div>
          </div>
        </div>
      ))}

      {statusModalFor && (
        <StatusUpdateModal
          complaint={statusModalFor}
          onClose={() => setStatusModalFor(null)}
          onSubmit={(status, note) => handleStatusSubmit(statusModalFor, status, note)}
        />
      )}
    </div>
  );
}
