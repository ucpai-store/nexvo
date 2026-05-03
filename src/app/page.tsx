'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Shield, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';

/* ───────── Single dynamic import for entire app shell ───────── */
const AppShell = dynamic(() => import('@/components/nexvo/AppShell'), {
  ssr: false,
  loading: () => <AppLoader />,
});

function AppLoader() {
  return (
    <div className="min-h-screen bg-[#070B14] flex items-center justify-center">
      <div className="text-center animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-gold-gradient flex items-center justify-center glow-gold mx-auto mb-4">
          <Shield className="w-8 h-8 text-[#070B14]" />
        </div>
        <h1 className="text-2xl font-bold text-gold-gradient mb-3">NEXVO</h1>
        <Loader2 className="w-6 h-6 text-[#D4AF37] animate-spin mx-auto" />
        <p className="text-muted-foreground text-xs mt-3">Build Value, Grow Future</p>
      </div>
    </div>
  );
}

export default function App() {
  const { loadFromStorage, hydrateAdmin, hydrateUser } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    loadFromStorage();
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
