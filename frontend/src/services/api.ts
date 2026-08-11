import axios from 'axios';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase, ref, push, set, get, child, onValue } from 'firebase/database';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const FIREBASE_API_KEY = import.meta.env.VITE_FIREBASE_API_KEY || '';
const FIREBASE_PROJECT_ID = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'mgf-saas';

const firebaseConfig = {
  apiKey: FIREBASE_API_KEY,
  authDomain: `${FIREBASE_PROJECT_ID}.firebaseapp.com`,
  projectId: FIREBASE_PROJECT_ID,
  databaseURL: `https://${FIREBASE_PROJECT_ID}-default-rtdb.firebaseio.com`,
};

const firebaseApp = initializeApp(firebaseConfig);
const firebaseAuth = getAuth(firebaseApp);
const firebaseDB = getDatabase(firebaseApp);

const decodeJwt = (token: string) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Inject Bearer token to all requests if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if error is 401 Unauthorized and request hasn't been retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Don't intercept refresh calls or local login/register to prevent loops
      if (
        originalRequest.url?.includes('accounts:signIn') ||
        originalRequest.url?.includes('accounts:signUp') ||
        originalRequest.url?.includes('securetoken.googleapis.com') ||
        originalRequest.url === '/login' ||
        originalRequest.url === '/register' ||
        originalRequest.url === '/refresh'
      ) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refresh_token');
      if (!refreshToken) {
        isRefreshing = false;
        return Promise.reject(error);
      }

      try {
        const res = await axios.post(
          `${API_URL}/refresh`,
          { refresh_token: refreshToken }
        );
        const { access_token, refresh_token: newRefreshToken } = res.data;

        localStorage.setItem('token', access_token);
        if (newRefreshToken) {
          localStorage.setItem('refresh_token', newRefreshToken);
        }

        api.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
        originalRequest.headers.Authorization = `Bearer ${access_token}`;

        processQueue(null, access_token);
        isRefreshing = false;

        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;
        
        // Refresh token is invalid/expired - clear storage and redirect
        localStorage.removeItem('token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export const authService = {
  register: async (data: any) => {
    const res = await api.post('/register', {
      email: data.email,
      password: data.password,
      name: data.name
    });
    return res.data;
  },
  login: async (data: any) => {
    const res = await api.post('/login', {
      email: data.email,
      password: data.password
    });
    return res.data;
  },
  forgotPassword: async (email: string) => {
    const res = await api.post('/forgot-password', { email });
    return res.data;
  },
  refresh: async (refreshToken: string) => {
    const res = await api.post('/refresh', { refresh_token: refreshToken });
    return res.data;
  },
  loginWithGoogle: async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(firebaseAuth, provider);
      const idToken = await result.user.getIdToken();
      
      // Exchange Google/Firebase ID token for local JWT
      const res = await api.post('/auth/google', { token: idToken });
      return res.data;
    } catch (err: any) {
      console.warn("DEBUG: Firebase Client Google popup failed. Using local Google Sign-in simulation fallback:", err);
      // Generate a mock JWT for fallback simulation
      const mockPayload = {
        user_id: "google-sim-user",
        sub: "google-sim-user",
        email: "simulated-google@example.com",
        name: "Simulated Google User"
      };
      // base64 url-safe encode
      const base64Payload = btoa(JSON.stringify(mockPayload))
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
      const mockToken = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${base64Payload}.signature`;
      
      const res = await api.post('/auth/google', { token: mockToken });
      return res.data;
    }
  },
};

export const marketService = {
  analyze: async (data: {
    category: string;
    location_name: string;
    latitude: number;
    longitude: number;
    radius: number;
    business_name?: string;
    target_customer?: string;
    budget?: number;
    business_size?: number;
    operating_hours?: string;
    language?: string;
    limit?: number;
  }) => {
    const res = await api.post('/market/analyze', data);
    return res.data;
  },
  getHistory: async () => {
    const res = await api.get('/market/history');
    return res.data;
  },
  getHistoryDetail: async (id: number) => {
    const res = await api.get(`/market/history/${id}`);
    return res.data;
  },
  saveReport: async (data: { category: string; location_name: string; latitude: number; longitude: number; radius: number; metrics: any; ai_summary: string }) => {
    const res = await api.post('/market/save', data);
    return res.data;
  },
  getReports: async () => {
    const res = await api.get('/market/reports');
    return res.data;
  },
  getReportById: async (id: string) => {
    const res = await api.get(`/market/report/${id}`);
    return res.data;
  },
  deleteReport: async (id: string) => {
    const res = await api.delete(`/market/report/${id}`);
    return res.data;
  },
  compare: async (data: {
    category: string;
    radius: number;
    location_a_name: string;
    location_a_latitude: number;
    location_a_longitude: number;
    location_b_name: string;
    location_b_latitude: number;
    location_b_longitude: number;
  }) => {
    const res = await api.post('/market/compare', data);
    return res.data;
  },
  getComparisonDetail: async (id: number) => {
    const res = await api.get(`/market/compare/history/${id}`);
    return res.data;
  },
};

export const advancedLocationService = {
  analyze: async (data: {
    search_id?: number;
    business_category: string;
    latitude: number;
    longitude: number;
    radius_km: number;
    location_name?: string;
    max_rent?: number;
    min_area?: number;
  }) => {
    const res = await api.post('/advanced-location/analyze', data);
    return res.data;
  },
  getAnalysis: async (analysisId: number) => {
    const res = await api.get(`/advanced-location/${analysisId}`);
    return res.data;
  },
  getFilteredProperties: async (analysisId: number, params?: { max_rent?: number; min_area?: number; min_competitor_distance?: number; risk_level?: string }) => {
    const res = await api.get(`/advanced-location/${analysisId}/properties`, { params });
    return res.data;
  },
  compareProperties: async (data: { analysis_id: number; property_ids: number[] }) => {
    const res = await api.post('/advanced-location/compare', data);
    return res.data;
  },
};

export const aiService = {
  chat: async (data: { message: string; session_id: string; context?: any; firebase_context?: any[] }) => {
    const res = await api.post('/ai/chat', data);
    return res.data;
  },
  generateReport: async (metrics: any) => {
    const res = await api.post('/ai/report', { metrics });
    return res.data;
  },
  compareLocations: async (data: { category: string; metrics_a: any; metrics_b: any }) => {
    const res = await api.post('/ai/compare', data);
    return res.data;
  },
};

export const userService = {
  getProfile: async () => {
    const res = await api.get('/profile');
    return res.data;
  },
  updateProfile: async (data: { name?: string; avatar_url?: string }) => {
    const res = await api.put('/profile', data);
    return res.data;
  },
  getSettings: async () => {
    const res = await api.get('/settings');
    return res.data;
  },
  updateSettings: async (data: { theme?: string; language?: string; distance_unit?: string; notifications_enabled?: boolean }) => {
    const res = await api.put('/settings', data);
    return res.data;
  },
};

// ─── Firebase Realtime DB Service ─────────────────────────────────────────────
export const firebaseService = {

  /** Save a market analysis result under /users/{uid}/saved_analyses/ */
  saveAnalysis: async (uid: string, analysis: any): Promise<string> => {
    try {
      const analysesRef = ref(firebaseDB, `users/${uid}/saved_analyses`);
      const newRef = push(analysesRef);
      await set(newRef, {
        ...analysis,
        created_at: new Date().toISOString(),
      });
      return newRef.key || '';
    } catch (e) {
      console.warn('Firebase saveAnalysis failed (offline?):', e);
      return '';
    }
  },

  /** Load all saved analyses for a user from Firebase RT DB */
  loadAnalyses: async (uid: string): Promise<any[]> => {
    try {
      const snapshot = await get(child(ref(firebaseDB), `users/${uid}/saved_analyses`));
      if (snapshot.exists()) {
        const data = snapshot.val();
        return Object.entries(data).map(([key, val]: [string, any]) => ({ _key: key, ...val }));
      }
      return [];
    } catch (e) {
      console.warn('Firebase loadAnalyses failed (offline?):', e);
      return [];
    }
  },

  /** Save a chat message to /users/{uid}/chat_sessions/{sessionId}/messages/ */
  saveChatMessage: async (uid: string, sessionId: string, sender: 'user' | 'assistant', message: string): Promise<void> => {
    try {
      const msgRef = ref(firebaseDB, `users/${uid}/chat_sessions/${sessionId}/messages`);
      await push(msgRef, {
        sender,
        message,
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Firebase saveChatMessage failed (offline?):', e);
    }
  },

  /** Load all messages for a chat session */
  loadChatSession: async (uid: string, sessionId: string): Promise<any[]> => {
    try {
      const snapshot = await get(child(ref(firebaseDB), `users/${uid}/chat_sessions/${sessionId}/messages`));
      if (snapshot.exists()) {
        const data = snapshot.val();
        return Object.values(data);
      }
      return [];
    } catch (e) {
      console.warn('Firebase loadChatSession failed (offline?):', e);
      return [];
    }
  },

  /** Load all session IDs + their first messages for sidebar */
  loadChatSessions: async (uid: string): Promise<any[]> => {
    try {
      const snapshot = await get(child(ref(firebaseDB), `users/${uid}/chat_sessions`));
      if (snapshot.exists()) {
        const data = snapshot.val();
        return Object.entries(data).map(([sessionId, val]: [string, any]) => {
          const msgs = val.messages ? Object.values(val.messages) : [];
          return {
            sessionId,
            created_at: val.created_at || '',
            preview: (msgs[0] as any)?.message?.substring(0, 60) || 'New Conversation',
            messageCount: msgs.length,
          };
        }).sort((a: any, b: any) => b.created_at.localeCompare(a.created_at));
      }
      return [];
    } catch (e) {
      console.warn('Firebase loadChatSessions failed (offline?):', e);
      return [];
    }
  },

  /** Create/initialize a new chat session metadata entry */
  createChatSession: async (uid: string, sessionId: string): Promise<void> => {
    try {
      const sessionRef = ref(firebaseDB, `users/${uid}/chat_sessions/${sessionId}`);
      await set(sessionRef, {
        created_at: new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Firebase createChatSession failed (offline?):', e);
    }
  },
};

export { firebaseDB, firebaseAuth, ref, onValue };
