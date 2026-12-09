import React, { createContext, useContext, useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { api } from '../services/api';
import { User, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  socket: Socket | null;
  isConnected: boolean;
  telemetryMode: 'socket' | 'rest' | 'offline';
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'supplier' | 'driver';
    organization?: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('rescuesync_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('rescuesync_token'));
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [telemetryMode, setTelemetryMode] = useState<'socket' | 'rest' | 'offline'>('offline');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('rescuesync:unauthorized', onUnauthorized);
    return () => window.removeEventListener('rescuesync:unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (!token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
        setTelemetryMode('offline');
      }
      return;
    }

    // Vercel serverless functions do not host persistent WebSocket servers; use REST Live Sync cleanly
    if (SOCKET_URL.includes('vercel.app')) {
      setIsConnected(true);
      setTelemetryMode('rest');
      return;
    }

    const s = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 2,
    });
    s.on('connect', () => {
      setIsConnected(true);
      setTelemetryMode('socket');
    });
    s.on('connect_error', () => {
      setIsConnected(true);
      setTelemetryMode('rest');
    });
    s.on('disconnect', () => {
      setIsConnected(false);
      setTelemetryMode('offline');
    });
    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [token]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token: newToken, user: newUser } = res.data.data;
      localStorage.setItem('rescuesync_token', newToken);
      localStorage.setItem('rescuesync_user', JSON.stringify(newUser));
      setToken(newToken);
      setUser(newUser);
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    role: 'supplier' | 'driver';
    organization?: string;
    phone?: string;
  }) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', payload);
      const { token: newToken, user: newUser } = res.data.data;
      localStorage.setItem('rescuesync_token', newToken);
      localStorage.setItem('rescuesync_user', JSON.stringify(newUser));
      setToken(newToken);
      setUser(newUser);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('rescuesync_token');
    localStorage.removeItem('rescuesync_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, socket, isConnected, telemetryMode, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function hasRole(user: User | null, roles: UserRole[]): boolean {
  return Boolean(user && roles.includes(user.role));
}
