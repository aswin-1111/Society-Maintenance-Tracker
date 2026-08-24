import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../../api/client';
import { CATEGORIES, label } from '../../constants';

export default function NewComplaint() {
  const navigate = useNavigate();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function handlePhoto(e) {
    const file = e.target.files[0] || null;
    setPhoto(file);
    setPreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('description', description);
      if (photo) formData.append('photo', photo);

      const res = await client.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate(`/complaints/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit complaint');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Raise a Complaint</h1>
          <p>Give as much detail as you can — a photo helps maintenance staff diagnose faster.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 520 }}>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{label(c)}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue…" />
          </div>
          <div className="form-group">
            <label>Photo (optional)</label>
            <input type="file" accept="image/*" onChange={handlePhoto} />
            {preview && <img src={preview} alt="Preview" style={{ marginTop: 8, maxWidth: 180, borderRadius: 8 }} />}
          </div>
          <button className="btn btn-primary" disabled={busy} type="submit">
            {busy ? 'Submitting…' : 'Submit Complaint'}
          </button>
        </form>
      </div>
    </div>
  );
}
