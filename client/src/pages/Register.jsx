import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiMessage } from '../api/axios';

export default function Register() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      await register(fields);
      navigate('/', { replace: true });
    } catch (failure) {
      setError(apiMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Register</h1>
      <form onSubmit={submit}>
        <label>Name <input name="name" autoComplete="name" required /></label>
        <label>Email <input name="email" type="email" autoComplete="email" required /></label>
        <label>Password <input name="password" type="password" autoComplete="new-password" minLength="8" required /></label>
        <button disabled={loading || busy}>Create account</button>
      </form>
      {busy && <p role="status">Submitting…</p>}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
