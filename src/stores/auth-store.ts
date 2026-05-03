import { create } from 'zustand';

interface User {
  id: string;
  userId: string;
  whatsapp: string;
  name: string;
  avatar: string;
  referralCode: string;
  level: string;
  mainBalance: number;
  profitBalance: number;
  totalDeposit: number;
  totalWithdraw: number;
  totalProfit: number;
  isSuspended: boolean;
  createdAt: string;
}

interface Admin {
  id: string;
  username: string;
  email: string;
  name: string;
  role: string;
  lastLogin: string | null;
}

interface AuthState {
  user: User | null;
  admin: Admin | null;
  token: string | null;
  adminToken: string | null;
  isLoading: boolean;
  
  setUser: (user: User | null) => void;
  setAdmin: (admin: Admin | null) => void;
  setToken: (token: string | null) => void;
  setAdminToken: (token: string | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
  adminLogout: () => void;
  loadFromStorage: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  admin: null,
  token: null,
  adminToken: null,
  isLoading: true,
  
  setUser: (user) => set({ user }),
  setAdmin: (admin) => set({ admin }),
  setToken: (token) => {
    if (token) localStorage.setItem('nexvo_token', token);
    else localStorage.removeItem('nexvo_token');
    set({ token });
  },
  setAdminToken: (token) => {
    if (token) localStorage.setItem('nexvo_admin_token', token);
    else localStorage.removeItem('nexvo_admin_token');
    set({ adminToken: token });
  },
  setLoading: (isLoading) => set({ isLoading }),
  logout: () => {
    localStorage.removeItem('nexvo_token');
    set({ user: null, token: null });
  },
  adminLogout: () => {
    localStorage.removeItem('nexvo_admin_token');
    set({ admin: null, adminToken: null });
  },
  loadFromStorage: () => {
    const token = localStorage.getItem('nexvo_token');
    const adminToken = localStorage.getItem('nexvo_admin_token');
    set({ token, adminToken, isLoading: false });
  },
}));
