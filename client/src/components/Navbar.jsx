import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiMessage } from '../api/axios';

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    setError('');
    try { await logout(); }
    catch (failure) { setError(apiMessage(failure)); }
    finally { setBusy(false); }
  }

  return (
    <header>
      <nav aria-label="Main navigation">
        <Link className="brand" to="/">TripTrack</Link>
        <NavLink to="/" end>Tours</NavLink>
        {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        {user && <button onClick={signOut} disabled={busy}>{busy ? 'Signing out…' : 'Sign out'}</button>}
        {!loading && !user && <><NavLink to="/login">Sign in</NavLink><NavLink to="/register">Register</NavLink></>}
      </nav>
      {error && <p role="alert">{error}</p>}
    </header>
  );
}
