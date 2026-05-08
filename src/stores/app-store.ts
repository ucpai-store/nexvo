import { create } from 'zustand';

export type Page = 
  | 'home' | 'login' | 'register' | 'otp' | 'forgot-password'
  | 'dashboard' | 'products' | 'product-detail' | 'deposit' | 'withdraw'
  | 'bank' | 'history' | 'settings' | 'referral' | 'download' | 'paket' | 'network' | 'assets'
  | 'salary-bonus' | 'matching-bonus'
  | 'admin-login' | 'admin-dashboard' | 'admin-users' | 'admin-products'
  | 'admin-deposits' | 'admin-withdrawals' | 'admin-asset' | 'admin-payment'
  | 'admin-app' | 'admin-banners' | 'admin-settings' | 'admin-live'
  | 'admin-api-keys' | 'admin-api-key' | 'admin-system' | 'admin-appearance';

interface AppState {
  currentPage: Page;
  pageData: Record<string, unknown>;
  sidebarOpen: boolean;
  adminSidebarOpen: boolean;
  
  navigate: (page: Page, data?: Record<string, unknown>) => void;
  setSidebarOpen: (open: boolean) => void;
  setAdminSidebarOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentPage: 'login',
  pageData: {},
  sidebarOpen: false,
  adminSidebarOpen: false,
  
  navigate: (page, data = {}) => {
    set({ currentPage: page, pageData: data, sidebarOpen: false, adminSidebarOpen: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setAdminSidebarOpen: (open) => set({ adminSidebarOpen: open }),
}));
