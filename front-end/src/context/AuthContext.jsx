import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) { setLoading(false); return; }
    try {
      const res = await authService.getCurrentUser();
      setUser(res.data.data);
    } catch {
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCurrentUser(); }, [fetchCurrentUser]);

  const login = useCallback((token) => {
    localStorage.setItem('token', token);
    setLoading(true);
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  const isAdmin = () => user?.role === 'ADMIN';
  const isGuest = () => user?.role === 'GUEST';
  const isAuthenticated = () => !!user;
  // Full member = USER or ADMIN (not guest)
  const isMember = () => user?.role === 'USER' || user?.role === 'ADMIN';

  return (
    <AuthContext.Provider value={{
      user, loading, login, logout,
      isAdmin, isGuest, isMember, isAuthenticated, fetchCurrentUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
