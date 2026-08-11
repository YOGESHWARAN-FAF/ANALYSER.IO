import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, userService } from '../services/api';

interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, name: string) => Promise<User>;
  logout: () => void;
  updateUser: (name: string, avatarUrl: string) => void;
  loginWithGoogle: () => Promise<User>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const parseAuthErrorMessage = (err: any): string => {
  if (!err) return 'An unexpected authentication error occurred.';
  
  const data = err.response?.data;
  let msg = '';
  
  if (typeof data === 'string') {
    msg = data;
  } else if (data?.detail) {
    if (typeof data.detail === 'string') {
      msg = data.detail;
    } else if (Array.isArray(data.detail)) {
      msg = data.detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ');
    } else {
      msg = JSON.stringify(data.detail);
    }
  } else if (data?.error?.message) {
    msg = data.error.message;
  } else if (err.message) {
    msg = err.message;
  }
  
  if (!msg) msg = String(err);
  
  const lowerMsg = msg.toLowerCase();
  if (
    msg.includes('EMAIL_EXISTS') || 
    lowerMsg.includes('already registered') || 
    lowerMsg.includes('already exists') ||
    lowerMsg.includes('already in use')
  ) {
    return 'A user with this email address is already registered. Please sign in instead.';
  }
  if (
    msg.includes('EMAIL_NOT_FOUND') || 
    lowerMsg.includes('user_not_found') ||
    lowerMsg.includes('user not found') ||
    lowerMsg.includes('no user record')
  ) {
    return 'No account found with this email address. Please register first.';
  }
  if (
    msg.includes('INVALID_PASSWORD') || 
    msg.includes('INVALID_LOGIN_CREDENTIALS') ||
    lowerMsg.includes('incorrect email') ||
    lowerMsg.includes('incorrect password') ||
    lowerMsg.includes('invalid password')
  ) {
    return 'Incorrect email address or password. Please try again.';
  }
  if (
    msg.includes('INVALID_EMAIL') || 
    lowerMsg.includes('invalid email') ||
    lowerMsg.includes('valid email')
  ) {
    return 'Please enter a valid email address.';
  }
  if (msg.includes('WEAK_PASSWORD') || lowerMsg.includes('weak password')) {
    return 'Password should be at least 6 characters.';
  }
  if (msg.includes('USER_DISABLED') || lowerMsg.includes('disabled')) {
    return 'This user account has been disabled.';
  }
  if (msg.includes('TOO_MANY_ATTEMPTS')) {
    return 'Too many login attempts. Please try again later.';
  }
  
  return msg;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [refreshToken, setRefreshToken] = useState<string | null>(localStorage.getItem('refresh_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        try {
          const profile = await userService.getProfile();
          setUser({
            id: profile.id,
            email: profile.email,
            name: profile.name,
            avatar_url: profile.avatar_url,
          });
        } catch (error) {
          console.error("Session restoration failed:", error);
          logout();
        }
      }
      setLoading(false);
    };
    initAuth();
  }, [token]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const data = await authService.login({ email, password });
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      setToken(data.access_token);
      setRefreshToken(data.refresh_token);
      setUser(data.user);
      return data.user;
    } catch (err: any) {
      setLoading(false);
      throw new Error(parseAuthErrorMessage(err));
    }
  };

  const register = async (email: string, password: string, name: string) => {
    setLoading(true);
    try {
      const data = await authService.register({ email, password, name });
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      setToken(data.access_token);
      setRefreshToken(data.refresh_token);
      setUser(data.user);
      return data.user;
    } catch (err: any) {
      setLoading(false);
      throw new Error(parseAuthErrorMessage(err));
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    setToken(null);
    setRefreshToken(null);
    setUser(null);
    setLoading(false);
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const data = await authService.loginWithGoogle();
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      setToken(data.access_token);
      setRefreshToken(data.refresh_token);
      setUser(data.user);
      return data.user;
    } catch (err: any) {
      setLoading(false);
      throw new Error(parseAuthErrorMessage(err));
    }
  };

  const updateUser = (name: string, avatarUrl: string) => {
    if (user) {
      setUser({ ...user, name, avatar_url: avatarUrl });
    }
  };

  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ user, token, loading, isAuthenticated, login, register, logout, updateUser, loginWithGoogle }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
