'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useSiteStore } from '@/stores/site-store';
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
        <img src={logoUrl} alt="NEXVO" className="h-20 w-auto object-contain mb-3 mx-auto" onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-shield.png'; }} />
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
    // Fetch site settings (logo etc.)
    fetchSettings();
    // Use requestAnimationFrame to avoid synchronous setState in effect
    const raf = requestAnimationFrame(() => {
      setMounted(true);
      // Hydrate admin/user data from API after initial load
      // This ensures fresh data even after page refresh
      hydrateAdmin();
      hydrateUser();
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!mounted) {
    return <AppLoader />;
  }

  return <AppShell />;
}
