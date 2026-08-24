import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import client from '../../api/client';
import { STATUSES, CATEGORIES, label } from '../../constants';

const STATUS_COLOR = { OPEN: '#d97706', IN_PROGRESS: '#2563eb', RESOLVED: '#16a34a' };
const CATEGORY_COLOR = '#2563eb';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [threshold, setThreshold] = useState('');
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [thresholdMsg, setThresholdMsg] = useState('');

  function load() {
    client
      .get('/dashboard')
      .then((res) => {
        setStats(res.data);
        setThreshold(String(res.data.overdueThresholdDays));
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load dashboard'));
  }

  useEffect(() => { load(); }, []);

  async function handleThresholdSave(e) {
    e.preventDefault();
    setSavingThreshold(true);
    setThresholdMsg('');
    try {
      await client.put('/config/overdue-threshold', { days: Number(threshold) });
      setThresholdMsg('Saved. Overdue flags now use the new threshold.');
      load();
    } catch (err) {
      setThresholdMsg(err.response?.data?.error || 'Failed to save');
    } finally {
      setSavingThreshold(false);
    }
  }

  if (error) return <div className="error-banner">{error}</div>;
  if (!stats) return <div className="empty-state">Loading…</div>;

  const statusData = STATUSES.map((s) => ({ status: s, name: label(s), count: stats.byStatus[s] || 0 }));
  const categoryData = CATEGORIES.map((c) => ({ category: c, name: label(c), count: stats.byCategory[c] || 0 }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>A snapshot of complaint volume, backlog, and overdue risk.</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-tile">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total complaints</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value">{stats.byStatus.OPEN}</div>
          <div className="stat-label">Open</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value">{stats.byStatus.IN_PROGRESS}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value">{stats.byStatus.RESOLVED}</div>
          <div className="stat-label">Resolved</div>
        </div>
        <div className="stat-tile overdue">
          <div className="stat-value">{stats.overdueCount}</div>
          <div className="stat-label">Overdue (&gt;{stats.overdueThresholdDays}d open)</div>
        </div>
      </div>

      <div className="chart-grid">
        <div className="chart-card">
          <h3>Complaints by Status</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={statusData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
              <CartesianGrid stroke="#e1e0d9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#898781' }} axisLine={{ stroke: '#c3c2b7' }} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#898781' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 13, borderRadius: 8, border: '1px solid #e2e5e9' }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={56}>
                {statusData.map((d) => <Cell key={d.status} fill={STATUS_COLOR[d.status]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <table className="sr-table" style={{ width: '100%', fontSize: 12, marginTop: 8, borderCollapse: 'collapse' }}>
            <caption style={{ textAlign: 'left', color: '#6b7280', marginBottom: 4 }}>Data table</caption>
            <thead><tr><th style={{ textAlign: 'left' }}>Status</th><th style={{ textAlign: 'right' }}>Count</th></tr></thead>
            <tbody>
              {statusData.map((d) => (
                <tr key={d.status}><td>{d.name}</td><td style={{ textAlign: 'right' }}>{d.count}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="chart-card">
          <h3>Complaints by Category</h3>
          {categoryData.length === 0 ? (
            <div className="empty-state">No complaints yet.</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={categoryData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                  <CartesianGrid stroke="#e1e0d9" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#898781' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12, fill: '#52514e' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 13, borderRadius: 8, border: '1px solid #e2e5e9' }} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} fill={CATEGORY_COLOR} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
              <table className="sr-table" style={{ width: '100%', fontSize: 12, marginTop: 8, borderCollapse: 'collapse' }}>
                <caption style={{ textAlign: 'left', color: '#6b7280', marginBottom: 4 }}>Data table</caption>
                <thead><tr><th style={{ textAlign: 'left' }}>Category</th><th style={{ textAlign: 'right' }}>Count</th></tr></thead>
                <tbody>
                  {categoryData.map((d) => (
                    <tr key={d.category}><td>{d.name}</td><td style={{ textAlign: 'right' }}>{d.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>

      <div className="card" style={{ maxWidth: 420, marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Overdue Threshold</h3>
        <p style={{ color: '#6b7280', fontSize: '0.86rem', marginTop: -8 }}>
          Complaints still Open or In Progress past this many days are flagged overdue and surfaced first in the complaints list.
        </p>
        <form onSubmit={handleThresholdSave} className="threshold-row">
          <input type="number" min={1} value={threshold} onChange={(e) => setThreshold(e.target.value)} />
          <span>days</span>
          <button className="btn btn-primary btn-sm" type="submit" disabled={savingThreshold}>
            {savingThreshold ? 'Saving…' : 'Save'}
          </button>
        </form>
        {thresholdMsg && <div style={{ marginTop: 10, fontSize: '0.85rem', color: '#16a34a' }}>{thresholdMsg}</div>}
      </div>
    </div>
  );
}
