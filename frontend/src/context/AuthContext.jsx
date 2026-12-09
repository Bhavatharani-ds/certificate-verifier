import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const ROLE_DASHBOARD_PATHS = {
  SUPER_ADMIN: '/dashboard/super-admin',
  COLLEGE_ADMIN: '/dashboard/college',
  UNIVERSITY_ADMIN: '/dashboard/university',
  STUDENT: '/dashboard/student',
  COMPANY: '/dashboard/company',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    const token = localStorage.getItem('scvp_token');
    if (!token) {
      setUser(null);
      setStudentProfile(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setStudentProfile(res.data.studentProfile || null);
    } catch {
      localStorage.removeItem('scvp_token');
      setUser(null);
      setStudentProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const setSession = (token, userData) => {
    if (token) {
      localStorage.setItem('scvp_token', token);
    }
    setUser(userData);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors during logout
    } finally {
      localStorage.removeItem('scvp_token');
      setUser(null);
      setStudentProfile(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        loading,
        setUser,
        setSession,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
