'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield, LayoutDashboard, ShoppingBag, Wallet,
  ArrowDownCircle, ArrowUpCircle, History, Users,
  Settings, LogOut, X, Menu, ChevronRight, Crown,
  Home, Receipt, User, TrendingUp, Sun, Package,
  Banknote, GitCompare
} from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import { useSiteStore } from '@/stores/site-store';
import { getFileUrl } from '@/lib/file-url';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import LanguageSwitcher from '@/components/nexvo/shared/LanguageSwitcher';
import type { Page } from '@/stores/app-store';

/* ───────── Nav items ───────── */
const desktopNavKeys: { key: string; page: Page; icon: React.ElementType }[] = [
  { key: 'nav.home', page: 'home', icon: Home },
  { key: 'nav.dashboard', page: 'dashboard', icon: LayoutDashboard },
  { key: 'nav.products', page: 'products', icon: ShoppingBag },
  { key: 'nav.paket', page: 'paket', icon: TrendingUp },
  { key: 'nav.assets', page: 'assets', icon: Package },
  { key: 'nav.salaryBonus', page: 'salary-bonus', icon: Banknote },
  { key: 'nav.matchingBonus', page: 'matching-bonus', icon: GitCompare },
  { key: 'nav.deposit', page: 'deposit', icon: ArrowDownCircle },
  { key: 'nav.withdraw', page: 'withdraw', icon: ArrowUpCircle },
  { key: 'nav.history', page: 'history', icon: History },
  { key: 'nav.referral', page: 'referral', icon: Users },
  { key: 'nav.network', page: 'network', icon: Sun },
];

const mobileBottomKeys: { key: string; page: Page; icon: React.ElementType }[] = [
  { key: 'nav.home', page: 'home', icon: Home },
  { key: 'nav.dashboard', page: 'dashboard', icon: LayoutDashboard },
  { key: 'nav.wallet', page: 'deposit', icon: Wallet },
  { key: 'nav.network', page: 'network', icon: Sun },
  { key: 'nav.profile', page: 'settings', icon: User },
];

export default function UserHeader() {
  const { currentPage, navigate, sidebarOpen, setSidebarOpen } = useAppStore();
  const { user, logout } = useAuthStore();
  const { logoUrl } = useSiteStore();
  const t = useT();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('login');
  };

  const isActive = (page: Page) => currentPage === page;

  return (
    <>
      {/* Desktop / Top Header */}
      <motion.header
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 hidden md:block ${
          scrolled ? 'glass-strong shadow-lg shadow-black/20' : 'bg-[#070B14]/95'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-[72px]">
            {/* Logo */}
            <div
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => navigate('home')}
            >
              <img src={logoUrl} alt="NEXVO" className="h-10 w-auto object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo.png'; }} />
            </div>

            {/* Desktop Nav */}
            <nav className="flex items-center gap-1">
              {desktopNavKeys.map((item) => (
                <button
                  key={item.page}
                  onClick={() => navigate(item.page)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                    isActive(item.page)
                      ? 'bg-[#D4AF37]/10 text-[#D4AF37]'
                      : 'text-foreground/70 hover:text-foreground hover:bg-white/5'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {t(item.key)}
                </button>
              ))}
            </nav>

            {/* User Actions */}
            <div className="flex items-center gap-3">
              {/* Language Switcher */}
              <LanguageSwitcher />

              {/* User Info */}
              <div className="flex items-center gap-3 glass rounded-xl px-3 py-2">
                <div className="w-8 h-8 rounded-lg overflow-hidden bg-gold-gradient flex items-center justify-center text-xs font-bold text-[#070B14]">
                  {user?.avatar ? <img src={getFileUrl(user.avatar)} alt={user.name || 'User'} className="w-full h-full object-cover" /> : (user?.name?.charAt(0) || 'U')}
                </div>
                <div className="text-left">
                  <p className="text-foreground text-xs font-medium leading-tight">
                    {user?.name || 'User'}
                  </p>
                  <div className="flex items-center gap-1">
                    <Crown className="w-3 h-3 text-[#D4AF37]" />
                    <span className="text-[#D4AF37] text-[10px] font-medium">
                      {user?.level || 'Bronze'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => navigate('settings')}
                className="p-2 rounded-xl hover:bg-white/5 text-foreground/70 hover:text-foreground transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>

              <button
                onClick={handleLogout}
                className="p-2 rounded-xl hover:bg-red-500/10 text-foreground/70 hover:text-red-400 transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Mobile Top Bar */}
      <motion.header
        initial={{ y: -60 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className={`fixed top-0 left-0 right-0 z-40 md:hidden transition-all duration-300 ${
          scrolled ? 'glass-strong shadow-lg shadow-black/20' : 'bg-[#070B14]/95'
        }`}
      >
        <div className="flex items-center justify-between h-14 px-4">
          {/* Logo */}
          <div
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => navigate('home')}
          >
            <img src={logoUrl} alt="NEXVO" className="h-9 w-auto object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo.png'; }} />
          </div>

          <div className="flex items-center gap-2">
            {/* User Level Badge */}
            <div className="flex items-center gap-1 glass-gold rounded-lg px-2.5 py-1">
              <Crown className="w-3 h-3 text-[#D4AF37]" />
              <span className="text-[10px] font-semibold text-[#D4AF37]">{user?.level || 'Bronze'}</span>
            </div>

            {/* Sidebar Toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-xl hover:bg-white/5"
            >
              <Menu className="w-5 h-5 text-foreground" />
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-[280px] z-50 md:hidden glass-strong"
            >
              <div className="flex flex-col h-full">
                {/* Sidebar Header */}
                <div className="flex items-center justify-between p-4 border-b border-border">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-gold-gradient flex items-center justify-center text-sm font-bold text-[#070B14]">
                      {user?.avatar ? <img src={getFileUrl(user.avatar)} alt={user.name || 'User'} className="w-full h-full object-cover" /> : (user?.name?.charAt(0) || 'U')}
                    </div>
                    <div>
                      <p className="text-foreground font-medium text-sm">{user?.name || 'User'}</p>
                      <div className="flex items-center gap-1">
                        <Crown className="w-3 h-3 text-[#D4AF37]" />
                        <span className="text-[#D4AF37] text-xs">{user?.level || 'Bronze'}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="p-2 rounded-xl hover:bg-white/5"
                  >
                    <X className="w-5 h-5 text-foreground" />
                  </button>
                </div>

                {/* Sidebar Navigation */}
                <div className="flex-1 p-3 space-y-1 overflow-y-auto">
                  {desktopNavKeys.map((item, i) => (
                    <motion.button
                      key={item.page}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      onClick={() => {
                        navigate(item.page);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                        isActive(item.page)
                          ? 'bg-[#D4AF37]/10 text-[#D4AF37]'
                          : 'text-foreground/70 hover:text-foreground hover:bg-white/5'
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="flex-1 text-left">{t(item.key)}</span>
                      {isActive(item.page) && (
                        <ChevronRight className="w-4 h-4 text-[#D4AF37]" />
                      )}
                    </motion.button>
                  ))}
                </div>

                {/* Language Switcher in Sidebar */}
                <div className="px-4 py-3 border-t border-border">
                  <LanguageSwitcher />
                </div>

                {/* Sidebar Footer */}
                <div className="p-4 space-y-2 border-t border-border">
                  <button
                    onClick={() => {
                      navigate('settings');
                      setSidebarOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-foreground/70 hover:text-foreground hover:bg-white/5 transition-all"
                  >
                    <Settings className="w-5 h-5" />
                    {t('nav.settings')}
                  </button>
                  <button
                    onClick={() => {
                      handleLogout();
                      setSidebarOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400/70 hover:text-red-400 hover:bg-red-500/5 transition-all"
                  >
                    <LogOut className="w-5 h-5" />
                    {t('nav.logout')}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden">
        <div className="glass-strong border-t border-border">
          <div className="flex items-center justify-around h-16 px-2">
            {mobileBottomKeys.map((item) => {
              const active = isActive(item.page);
              return (
                <button
                  key={item.page}
                  onClick={() => navigate(item.page)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-xl transition-all ${
                    active ? 'text-[#D4AF37]' : 'text-foreground/50'
                  }`}
                >
                  <div className={`relative ${active ? 'scale-110' : ''} transition-transform`}>
                    {active && (
                      <div className="absolute -inset-2 rounded-xl bg-[#D4AF37]/10" />
                    )}
                    <item.icon className="w-5 h-5 relative" />
                  </div>
                  <span className={`text-[10px] font-medium ${active ? 'text-[#D4AF37]' : ''}`}>
                    {t(item.key)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        {/* Safe area spacer for iOS */}
        <div className="h-safe-area-inset-bottom bg-[rgba(7,11,20,0.95)]" />
      </div>

      {/* Content spacer */}
      <div className="h-14 md:h-16 lg:h-[72px]" />
    </>
  );
}
