import { create } from 'zustand';

const DEFAULT_LOGO = '/nexvo-logo-new.png';

interface SiteState {
  logoUrl: string;
  siteName: string;
  loaded: boolean;
  fetchSettings: () => Promise<void>;
  setLogoUrl: (url: string) => void;
  setSiteName: (name: string) => void;
}

export const useSiteStore = create<SiteState>((set) => ({
  logoUrl: DEFAULT_LOGO,
  siteName: 'NEXVO',
  loaded: false,

  fetchSettings: async () => {
    try {
      const res = await fetch('/api/site-settings');
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          const settings = data.data || {};
          set({
            logoUrl: settings.site_logo || DEFAULT_LOGO,
            siteName: settings.site_name || 'NEXVO',
            loaded: true,
          });
        }
      }
    } catch {
      // Silent fail - use defaults
      set({ loaded: true });
    }
  },

  setLogoUrl: (url: string) => set({ logoUrl: url }),
  setSiteName: (name: string) => set({ siteName: name }),
}));
