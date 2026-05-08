'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useSiteStore } from '@/stores/site-store';
import { useAppStore } from '@/stores/app-store';
import { getFileUrl } from '@/lib/file-url';

/* ───────── Single dynamic import for entire app shell ───────── */
const AppShell = dynamic(() => import('@/components/nexvo/AppShell'), {
  ssr: false,
  loading: () => <AppLoader />,
});

function AppLoader() {
  const { logoUrl } = useSiteStore();
  return (
    <div className="min-h-screen bg-[#070B14] flex items-center justify-center">
      <div className="text-center animate-fade-in">
        <img src={logoUrl} alt="NEXVO" className="h-20 w-auto object-contain mb-3 mx-auto" onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo.png'; }} />
        <Loader2 className="w-6 h-6 text-[#D4AF37] animate-spin mx-auto" />
      </div>
    </div>
  );
}

export default function App() {
  const { loadFromStorage, hydrateAdmin, hydrateUser } = useAuthStore();
  const { fetchSettings } = useSiteStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    loadFromStorage();
    fetchSettings();
    const raf = requestAnimationFrame(() => {
      setMounted(true);
      hydrateAdmin();
      hydrateUser();

      // Handle initial page based on auth state
      const { token } = useAuthStore.getState();
      const params = new URLSearchParams(window.location.search);
      const refCode = params.get('ref');

      if (refCode && !token) {
        // Referral link: go to register
        useAppStore.getState().navigate('register', { referralCode: refCode.toUpperCase() });
        window.history.replaceState({}, '', window.location.pathname);
      } else if (token) {
        // Already logged in: go to dashboard
        useAppStore.getState().navigate('dashboard');
      } else {
        // Not logged in: stay on login page (default)
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!mounted) {
    return <AppLoader />;
  }

  return <AppShell />;
}
