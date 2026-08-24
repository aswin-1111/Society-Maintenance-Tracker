import { useState } from 'react';
import { STATUSES, label } from '../constants';

export default function StatusUpdateModal({ complaint, onClose, onSubmit }) {
  const [status, setStatus] = useState(complaint.status === 'OPEN' ? 'IN_PROGRESS' : 'RESOLVED');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const availableStatuses = STATUSES.filter((s) => s !== complaint.status);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit(status, note);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Update Status — Complaint #{complaint.id}</h2>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>New status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {availableStatuses.map((s) => (
                <option key={s} value={s}>{label(s)}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Note (optional)</label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Plumber scheduled for tomorrow" />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
