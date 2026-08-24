import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import NoticeBoard from './pages/NoticeBoard';

import ComplaintList from './pages/resident/ComplaintList';
import NewComplaint from './pages/resident/NewComplaint';
import ComplaintDetail from './pages/resident/ComplaintDetail';

import AdminComplaints from './pages/admin/AdminComplaints';
import AdminNotices from './pages/admin/AdminNotices';
import AdminDashboard from './pages/admin/AdminDashboard';

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'ADMIN' ? '/admin/complaints' : '/complaints'} replace />;
}

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <div className="app-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/complaints" element={<ProtectedRoute role="RESIDENT"><ComplaintList /></ProtectedRoute>} />
          <Route path="/complaints/new" element={<ProtectedRoute role="RESIDENT"><NewComplaint /></ProtectedRoute>} />
          <Route path="/complaints/:id" element={<ProtectedRoute role="RESIDENT"><ComplaintDetail /></ProtectedRoute>} />
          <Route path="/notices" element={<ProtectedRoute role="RESIDENT"><NoticeBoard /></ProtectedRoute>} />

          <Route path="/admin/complaints" element={<ProtectedRoute role="ADMIN"><AdminComplaints /></ProtectedRoute>} />
          <Route path="/admin/notices" element={<ProtectedRoute role="ADMIN"><AdminNotices /></ProtectedRoute>} />
          <Route path="/admin/dashboard" element={<ProtectedRoute role="ADMIN"><AdminDashboard /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
}
