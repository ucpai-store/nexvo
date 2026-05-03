'use client';

import { Shield, Lock } from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import Header from '@/components/nexvo/shared/Header';
import Footer from '@/components/nexvo/shared/Footer';
import HomePage from '@/components/nexvo/pages/HomePage';
import LoginPage from '@/components/nexvo/pages/LoginPage';
import RegisterPage from '@/components/nexvo/pages/RegisterPage';
import OTPPage from '@/components/nexvo/pages/OTPPage';
import AdminLoginPage from '@/components/nexvo/pages/AdminLoginPage';
import UserDashboard from '@/components/nexvo/pages/UserDashboard';
import BankPage from '@/components/nexvo/pages/BankPage';
import DepositPage from '@/components/nexvo/pages/DepositPage';
import WithdrawPage from '@/components/nexvo/pages/WithdrawPage';
import HistoryPage from '@/components/nexvo/pages/HistoryPage';
import SettingsPage from '@/components/nexvo/pages/SettingsPage';
import ReferralPage from '@/components/nexvo/pages/ReferralPage';
import DownloadPage from '@/components/nexvo/pages/DownloadPage';
import ProductsPage from '@/components/nexvo/pages/ProductsPage';
import ProductDetailPage from '@/components/nexvo/pages/ProductDetailPage';
import AdminDashboardPage from '@/components/nexvo/pages/AdminDashboardPage';
import AdminUsersPage from '@/components/nexvo/pages/AdminUsersPage';
import AdminProductsPage from '@/components/nexvo/pages/AdminProductsPage';
import AdminDepositsPage from '@/components/nexvo/pages/AdminDepositsPage';
import AdminWithdrawalsPage from '@/components/nexvo/pages/AdminWithdrawalsPage';
import AdminAssetPage from '@/components/nexvo/pages/AdminAssetPage';
import AdminPaymentPage from '@/components/nexvo/pages/AdminPaymentPage';
import AdminAppPage from '@/components/nexvo/pages/AdminAppPage';
import AdminBannersPage from '@/components/nexvo/pages/AdminBannersPage';
import AdminSettingsPage from '@/components/nexvo/pages/AdminSettingsPage';
import AdminApiKeyPage from '@/components/nexvo/pages/AdminApiKeyPage';
import AdminLivePage from '@/components/nexvo/pages/AdminLivePage';
import UserHeader from '@/components/nexvo/UserHeader';
import AdminHeader from '@/components/nexvo/AdminHeader';
import AIChatBubble from '@/components/nexvo/shared/AIChatBubble';

/* ───────── Placeholder Page ───────── */
function PlaceholderPage({ title, icon: Icon }: { title: string; icon: React.ElementType }) {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh]">
      <div className="glass rounded-3xl p-8 sm:p-12 text-center max-w-md mx-auto glow-gold animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/10 flex items-center justify-center mx-auto mb-4">
          <Icon className="w-8 h-8 text-[#D4AF37]" />
        </div>
        <h2 className="text-foreground text-xl font-semibold mb-2">{title}</h2>
        <p className="text-muted-foreground text-sm">Halaman ini sedang dalam pengembangan</p>
      </div>
    </div>
  );
}

/* ───────── Page Router ───────── */
export default function AppShell() {
  const { currentPage } = useAppStore();
  const { token, adminToken } = useAuthStore();

  const publicOnlyPages = new Set(['login', 'register', 'otp']);

  // Admin pages - with route protection
  const isAdminPage = currentPage.startsWith('admin');
  if (isAdminPage) {
    // If on admin-login AND already has token → redirect to dashboard
    if (currentPage === 'admin-login' && adminToken) {
      return (
        <div className="min-h-screen bg-[#070B14]">
          <AdminHeader />
          <main className="lg:ml-[260px]">
            <AdminDashboardPage />
          </main>
          <AIChatBubble />
        </div>
      );
    }

    // If on admin-login AND no token → show login page
    if (currentPage === 'admin-login' && !adminToken) {
      return (
        <div className="min-h-screen bg-[#070B14]">
          <AdminLoginPage />
        </div>
      );
    }

    // If on any other admin page AND no token → redirect to admin login
    if (currentPage !== 'admin-login' && !adminToken) {
      return (
        <div className="min-h-screen bg-[#070B14]">
          <AdminLoginPage />
        </div>
      );
    }

    // Authenticated admin pages
    const adminPages: Record<string, React.ReactNode> = {
      'admin-dashboard': <AdminDashboardPage />,
      'admin-users': <AdminUsersPage />,
      'admin-products': <AdminProductsPage />,
      'admin-deposits': <AdminDepositsPage />,
      'admin-withdrawals': <AdminWithdrawalsPage />,
      'admin-asset': <AdminAssetPage />,
      'admin-payment': <AdminPaymentPage />,
      'admin-app': <AdminAppPage />,
      'admin-banners': <AdminBannersPage />,
      'admin-settings': <AdminSettingsPage />,
      'admin-api-key': <AdminApiKeyPage />,
      'admin-api-keys': <AdminApiKeyPage />,
      'admin-system': <AdminSettingsPage />,
      'admin-live': <AdminLivePage />,
    };

    return (
      <div className="min-h-screen bg-[#070B14]">
        <AdminHeader />
        <main className="lg:ml-[260px]">
          {adminPages[currentPage] || <PlaceholderPage title="404" icon={Shield} />}
        </main>
        <AIChatBubble />
      </div>
    );
  }

  const userPages: Record<string, React.ReactNode> = {
    dashboard: <UserDashboard />,
    products: <ProductsPage />,
    'product-detail': <ProductDetailPage />,
    deposit: <DepositPage />,
    withdraw: <WithdrawPage />,
    bank: <BankPage />,
    history: <HistoryPage />,
    settings: <SettingsPage />,
    referral: <ReferralPage />,
    download: <DownloadPage />,
  };

  const isUserPage = currentPage in userPages;
  if (token && isUserPage) {
    return (
      <div className="min-h-screen bg-[#070B14] flex flex-col">
        <UserHeader />
        <main className="flex-1">
          {userPages[currentPage]}
        </main>
        <div className="h-16 md:hidden" />
        <AIChatBubble />
      </div>
    );
  }

  if (token && publicOnlyPages.has(currentPage)) {
    return (
      <div className="min-h-screen bg-[#070B14] flex flex-col">
        <UserHeader />
        <main className="flex-1">
          <UserDashboard />
        </main>
        <div className="h-16 md:hidden" />
        <AIChatBubble />
      </div>
    );
  }

  const publicAuthPages: Record<string, React.ReactNode> = {
    products: <ProductsPage />,
    'product-detail': <ProductDetailPage />,
  };

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col">
      <Header />
      <main className="flex-1">
        {currentPage === 'home' ? (
          <HomePage />
        ) : currentPage === 'login' ? (
          <LoginPage />
        ) : currentPage === 'register' ? (
          <RegisterPage />
        ) : currentPage === 'otp' ? (
          <OTPPage />
        ) : currentPage in publicAuthPages ? (
          publicAuthPages[currentPage]
        ) : isUserPage ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="glass rounded-3xl p-8 sm:p-12 text-center max-w-md mx-auto glow-gold animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/10 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-[#D4AF37]" />
              </div>
              <h2 className="text-foreground text-xl font-semibold mb-2">Akses Ditolak</h2>
              <p className="text-muted-foreground text-sm mb-4">Silakan login terlebih dahulu</p>
            </div>
          </div>
        ) : (
          <HomePage />
        )}
      </main>
      <Footer />
      <AIChatBubble />
    </div>
  );
}
