import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const residentLinks = (
    <>
      <NavLink to="/complaints" end className="nav-link">My Complaints</NavLink>
      <NavLink to="/complaints/new" className="nav-link">Raise Complaint</NavLink>
      <NavLink to="/notices" className="nav-link">Notice Board</NavLink>
    </>
  );

  const adminLinks = (
    <>
      <NavLink to="/admin/complaints" className="nav-link">Complaints</NavLink>
      <NavLink to="/admin/notices" className="nav-link">Notice Board</NavLink>
      <NavLink to="/admin/dashboard" className="nav-link">Dashboard</NavLink>
    </>
  );

  return (
    <header className="navbar">
      <div className="navbar-brand">🏢 Society Maintenance Tracker</div>
      <nav className="navbar-links">{user.role === 'ADMIN' ? adminLinks : residentLinks}</nav>
      <div className="navbar-user">
        <span>{user.name} <em>({user.role === 'ADMIN' ? 'Admin' : 'Resident'})</em></span>
        <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
      </div>
    </header>
  );
}
