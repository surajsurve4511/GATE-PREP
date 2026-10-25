import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(localStorage.getItem('gate_access_token') || null);
  const [refreshToken, setRefreshToken] = useState(localStorage.getItem('gate_refresh_token') || null);
  const [loading, setLoading] = useState(true);

  const api = async (url, options = {}) => {
    const headers = { ...options.headers };
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }
    const response = await fetch(url, { ...options, headers });
    return response;
  };

  useEffect(() => {
    const fetchUser = async () => {
      if (!accessToken) {
        setLoading(false);
        return;
      }
      try {
        const response = await api('/api/auth/me');
        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
        } else {
          // Token might be invalid
          logout();
        }
      } catch (err) {
        console.error('Auth error:', err);
        logout();
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [accessToken]);

  const saveTokens = (access, refresh, userData) => {
    setAccessToken(access);
    setRefreshToken(refresh);
    setUser(userData);
    localStorage.setItem('gate_access_token', access);
    if (refresh) {
      localStorage.setItem('gate_refresh_token', refresh);
    }
  };

  const login = async (email, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    saveTokens(data.accessToken, data.refreshToken, data.user);
    return data;
  };

  const register = async (email, password, name) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    saveTokens(data.accessToken, data.refreshToken, data.user);
    return data;
  };

  const redeemInvite = async (email, password, name, code) => {
    const res = await fetch('/api/auth/redeem-invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name, code }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to redeem invite');
    saveTokens(data.accessToken, data.refreshToken, data.user);
    return data;
  };

  const logout = async () => {
    try {
      if (accessToken) {
        await api('/api/auth/logout', { method: 'POST' });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
      localStorage.removeItem('gate_access_token');
      localStorage.removeItem('gate_refresh_token');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated: !!user, login, register, redeemInvite, logout, api }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
