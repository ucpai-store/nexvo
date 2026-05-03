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

export const useSiteStore = create<SiteState>((set, get) => ({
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
          const newLogoUrl = settings.site_logo || DEFAULT_LOGO;
          // Add cache buster to force browser refresh if logo changed
          const currentLogo = get().logoUrl;
          // Only update if the base URL actually changed (ignore cache busters)
          const currentBase = currentLogo.split('?')[0];
          const newBase = newLogoUrl.split('?')[0];
          if (newBase !== currentBase || !currentLogo.includes('?')) {
            set({
              logoUrl: newBase + '?t=' + Date.now(),
              siteName: settings.site_name || 'NEXVO',
              loaded: true,
            });
          } else {
            set({ loaded: true });
          }
        }
      }
    } catch {
      set({ loaded: true });
    }
  },

  setLogoUrl: (url: string) => {
    // Always add cache buster when setting logo externally
    const base = url.split('?')[0];
    set({ logoUrl: base + '?t=' + Date.now() });
  },

  setSiteName: (name: string) => set({ siteName: name }),
}));
