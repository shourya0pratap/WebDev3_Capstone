import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { connectAuth } from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSessionState] = useState(null);
  const [loading, setLoading] = useState(true);
  // Interceptors need the newest token before React commits the next render.
  const token = useRef(null);
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);

  useEffect(() => { navigateRef.current = navigate; }, [navigate]);

  function setSession(next) {
    token.current = next?.accessToken ?? null;
    setSessionState(next);
  }

  useEffect(() => {
    const connection = connectAuth({
      getToken: () => token.current,
      setSession,
      onExpired: () => {
        if (!token.current) return;
        setSession(null);
        navigateRef.current('/login', { replace: true });
      },
    });

    // A missing cookie is expected for signed-out visitors.
    connection.refresh().catch(() => setSession(null)).finally(() => setLoading(false));
    return connection.disconnect;
  }, []);

  async function login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    setSession(data.data);
  }

  async function register(fields) {
    const { data } = await api.post('/auth/register', fields);
    setSession(data.data);
  }

  async function logout() {
    await api.post('/auth/logout');
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ user: session?.user, accessToken: session?.accessToken, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
