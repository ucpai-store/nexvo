import { create } from 'zustand';
import { getFileUrlStatic } from '@/lib/file-url';

const DEFAULT_LOGO = '/nexvo-logo-shield.png';

interface SiteState {
  logoUrl: string;
  siteName: string;
  loaded: boolean;
  fetchSettings: () => Promise<void>;
  setLogoUrl: (url: string) => void;
  setSiteName: (name: string) => void;
  refreshLogo: () => void;
}

/**
 * Convert a logo path from the database to a URL that bypasses Next.js static caching.
 * All uploaded files (site-logo-xxx, upload-xxx) go through /api/files/ route.
 */
function logoPathToUrl(logoPath: string): string {
  return getFileUrlStatic(logoPath);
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
          const newLogoPath = settings.site_logo || DEFAULT_LOGO;
          const newLogoUrl = logoPathToUrl(newLogoPath);
          const base = newLogoUrl.split('?')[0];
          set({
            logoUrl: base + '?t=' + Date.now(),
            siteName: settings.site_name || 'NEXVO',
            loaded: true,
          });
        }
      }
    } catch {
      set({ loaded: true });
    }
  },

  setLogoUrl: (url: string) => {
    // Always add cache buster when setting logo externally
    const fetchableUrl = logoPathToUrl(url);
    const base = fetchableUrl.split('?')[0];
    set({ logoUrl: base + '?t=' + Date.now() });
  },

  refreshLogo: () => {
    // Re-fetch from API to get the latest logo path
    // This ensures we get the correct filename after an upload
    fetch('/api/site-settings')
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          const settings = data.data || {};
          const newLogoPath = settings.site_logo || DEFAULT_LOGO;
          const newLogoUrl = logoPathToUrl(newLogoPath);
          const base = newLogoUrl.split('?')[0];
          set({
            logoUrl: base + '?t=' + Date.now(),
            siteName: settings.site_name || get().siteName,
          });
        }
      })
      .catch(() => {
        // Fallback: just refresh cache buster on current URL
        const currentBase = get().logoUrl.split('?')[0];
        set({ logoUrl: currentBase + '?t=' + Date.now() });
      });
  },

  setSiteName: (name: string) => set({ siteName: name }),
}));
