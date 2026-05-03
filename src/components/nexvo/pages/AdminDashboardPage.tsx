'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Users, ArrowDownCircle, ArrowUpCircle, ShoppingBag,
  Wallet, TrendingUp, Clock, AlertCircle, CheckCircle2,
  XCircle, Loader2, ChevronRight
} from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import { formatRupiah, formatNumber } from '@/lib/auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

/* ───────── Types ───────── */
interface DashboardStats {
  totalUsers: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalProducts: number;
  activePurchases: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  totalDepositAmount: number;
  totalWithdrawalAmount: number;
  totalMainBalance: number;
  totalProfitBalance: number;
}

interface PendingItem {
  id: string;
  userName: string;
  amount: number;
  createdAt: string;
  status: string;
}

/* ═══════════════════════════════════════════
   ADMIN DASHBOARD PAGE
   ═══════════════════════════════════════════ */
export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pendingDeposits, setPendingDeposits] = useState<PendingItem[]>([]);
  const [pendingWithdrawals, setPendingWithdrawals] = useState<PendingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<Record<string, boolean>>({});
  const { adminToken } = useAuthStore();
  const { navigate } = useAppStore();
  const { toast } = useToast();

  const fetchData = useCallback(() => {
    if (!adminToken) return;

    Promise.all([
      fetch('/api/admin/stats', { headers: { Authorization: `Bearer ${adminToken}` } }).then((r) => r.json()),
      fetch('/api/admin/deposits', { headers: { Authorization: `Bearer ${adminToken}` } })
        .then((r) => r.json())
        .then((res) => {
          if (res.success) {
            const pending = res.data
              .filter((d: { status: string; user: { name: string } }) => d.status === 'pending')
              .slice(0, 5)
              .map((d: { id: string; amount: number; createdAt: string; status: string; user: { name: string } }) => ({
                id: d.id,
                userName: d.user?.name || 'Unknown',
                amount: d.amount,
                createdAt: d.createdAt,
                status: d.status,
              }));
            setPendingDeposits(pending);
          }
        }),
      fetch('/api/admin/withdrawals', { headers: { Authorization: `Bearer ${adminToken}` } })
        .then((r) => r.json())
        .then((res) => {
          if (res.success) {
            const pending = res.data
              .filter((w: { status: string; user: { name: string } }) => w.status === 'pending')
              .slice(0, 5)
              .map((w: { id: string; amount: number; createdAt: string; status: string; user: { name: string } }) => ({
                id: w.id,
                userName: w.user?.name || 'Unknown',
                amount: w.amount,
                createdAt: w.createdAt,
                status: w.status,
              }));
            setPendingWithdrawals(pending);
          }
        }),
    ])
      .then(([statsRes]) => {
        if (statsRes.success) setStats(statsRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [adminToken]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDepositAction = async (id: string, action: 'approve' | 'reject') => {
    setProcessing((p) => ({ ...p, [`dep-${id}`]: true }));
    try {
      const res = await fetch('/api/admin/deposits', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id, status: action === 'approve' ? 'approved' : 'rejected' }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: `Deposit ${action === 'approve' ? 'disetujui' : 'ditolak'}` });
        fetchData();
      } else {
        toast({ title: 'Gagal', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setProcessing((p) => ({ ...p, [`dep-${id}`]: false }));
    }
  };

  const handleWithdrawalAction = async (id: string, action: 'approve' | 'reject') => {
    setProcessing((p) => ({ ...p, [`wd-${id}`]: true }));
    try {
      const res = await fetch('/api/admin/withdrawals', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id, status: action === 'approve' ? 'approved' : 'rejected' }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: `Withdrawal ${action === 'approve' ? 'disetujui' : 'ditolak'}` });
        fetchData();
      } else {
        toast({ title: 'Gagal', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setProcessing((p) => ({ ...p, [`wd-${id}`]: false }));
    }
  };

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: Users,
      color: 'text-emerald-400',
      bg: 'bg-emerald-400/10',
      format: 'number' as const,
    },
    {
      label: 'Total Deposits',
      value: stats?.totalDepositAmount || 0,
      icon: ArrowDownCircle,
      color: 'text-blue-400',
      bg: 'bg-blue-400/10',
      format: 'currency' as const,
    },
    {
      label: 'Total Withdrawals',
      value: stats?.totalWithdrawalAmount || 0,
      icon: ArrowUpCircle,
      color: 'text-orange-400',
      bg: 'bg-orange-400/10',
      format: 'currency' as const,
    },
    {
      label: 'Total Purchases',
      value: stats?.activePurchases || 0,
      icon: ShoppingBag,
      color: 'text-[#D4AF37]',
      bg: 'bg-[#D4AF37]/10',
      format: 'number' as const,
    },
    {
      label: 'Saldo Sistem',
      value: (stats?.totalMainBalance || 0) + (stats?.totalProfitBalance || 0),
      icon: Wallet,
      color: 'text-purple-400',
      bg: 'bg-purple-400/10',
      format: 'currency' as const,
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-gold-gradient">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Ringkasan statistik dan aktivitas terkini</p>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {statCards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="glass glow-gold rounded-2xl p-4 sm:p-5 hover:glow-gold-strong transition-all"
          >
            <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center mb-3`}>
              <card.icon className={`w-5 h-5 ${card.color}`} />
            </div>
            <p className={`text-xl sm:text-2xl font-bold ${card.color}`}>
              {card.format === 'currency'
                ? formatRupiah(card.value)
                : formatNumber(card.value)}
            </p>
            <p className="text-muted-foreground text-xs mt-1">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <div className="glass rounded-xl p-3 text-center">
          <p className="text-foreground font-semibold">{stats?.totalProducts || 0}</p>
          <p className="text-muted-foreground text-[10px]">Produk Aktif</p>
        </div>
        <div className="glass rounded-xl p-3 text-center">
          <p className="text-yellow-400 font-semibold">{stats?.pendingDeposits || 0}</p>
          <p className="text-muted-foreground text-[10px]">Deposit Pending</p>
        </div>
        <div className="glass rounded-xl p-3 text-center">
          <p className="text-orange-400 font-semibold">{stats?.pendingWithdrawals || 0}</p>
          <p className="text-muted-foreground text-[10px]">Withdrawal Pending</p>
        </div>
        <div className="glass rounded-xl p-3 text-center">
          <p className="text-emerald-400 font-semibold">{stats?.activePurchases || 0}</p>
          <p className="text-muted-foreground text-[10px]">Aset Aktif</p>
        </div>
      </div>

      {/* Pending Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Deposits */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-2xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ArrowDownCircle className="w-5 h-5 text-blue-400" />
              <h3 className="text-foreground font-semibold">Deposit Pending</h3>
            </div>
            {pendingDeposits.length > 0 && (
              <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-[10px]">
                {pendingDeposits.length} menunggu
              </Badge>
            )}
          </div>

          {pendingDeposits.length > 0 ? (
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {pendingDeposits.map((item) => (
                <div key={item.id} className="flex items-center justify-between glass rounded-xl p-3">
                  <div className="flex-1 min-w-0 mr-3">
                    <p className="text-foreground text-sm font-medium truncate">{item.userName}</p>
                    <p className="text-emerald-400 text-sm font-semibold">{formatRupiah(item.amount)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDepositAction(item.id, 'approve')}
                      disabled={processing[`dep-${item.id}`]}
                      className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                    >
                      {processing[`dep-${item.id}`] ? (
                        <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDepositAction(item.id, 'reject')}
                      disabled={processing[`dep-${item.id}`]}
                      className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center hover:bg-red-500/20 transition-colors disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <CheckCircle2 className="w-10 h-10 text-emerald-400/30 mx-auto mb-2" />
              <p className="text-muted-foreground text-sm">Tidak ada deposit pending</p>
            </div>
          )}

          <Button
            variant="outline"
            onClick={() => navigate('admin-deposits')}
            className="w-full mt-4 rounded-xl border-[#D4AF37]/20 text-foreground hover:bg-white/5"
          >
            Lihat Semua Deposit
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </motion.div>

        {/* Pending Withdrawals */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="glass rounded-2xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ArrowUpCircle className="w-5 h-5 text-orange-400" />
              <h3 className="text-foreground font-semibold">Withdrawal Pending</h3>
            </div>
            {pendingWithdrawals.length > 0 && (
              <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-[10px]">
                {pendingWithdrawals.length} menunggu
              </Badge>
            )}
          </div>

          {pendingWithdrawals.length > 0 ? (
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {pendingWithdrawals.map((item) => (
                <div key={item.id} className="flex items-center justify-between glass rounded-xl p-3">
                  <div className="flex-1 min-w-0 mr-3">
                    <p className="text-foreground text-sm font-medium truncate">{item.userName}</p>
                    <p className="text-orange-400 text-sm font-semibold">{formatRupiah(item.amount)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleWithdrawalAction(item.id, 'approve')}
                      disabled={processing[`wd-${item.id}`]}
                      className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                    >
                      {processing[`wd-${item.id}`] ? (
                        <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      )}
                    </button>
                    <button
                      onClick={() => handleWithdrawalAction(item.id, 'reject')}
                      disabled={processing[`wd-${item.id}`]}
                      className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center hover:bg-red-500/20 transition-colors disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <CheckCircle2 className="w-10 h-10 text-emerald-400/30 mx-auto mb-2" />
              <p className="text-muted-foreground text-sm">Tidak ada withdrawal pending</p>
            </div>
          )}

          <Button
            variant="outline"
            onClick={() => navigate('admin-withdrawals')}
            className="w-full mt-4 rounded-xl border-[#D4AF37]/20 text-foreground hover:bg-white/5"
          >
            Lihat Semua Withdrawal
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-6"
      >
        <h3 className="text-foreground font-semibold mb-3">Aksi Cepat</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Kelola Produk', page: 'admin-products' as const, icon: ShoppingBag, color: 'text-[#D4AF37]' },
            { label: 'Kelola User', page: 'admin-users' as const, icon: Users, color: 'text-emerald-400' },
            { label: 'Live Activity', page: 'admin-live' as const, icon: Clock, color: 'text-blue-400' },
            { label: 'Pengaturan', page: 'admin-settings' as const, icon: TrendingUp, color: 'text-purple-400' },
          ].map((action) => (
            <button
              key={action.label}
              onClick={() => navigate(action.page)}
              className="glass glow-gold rounded-2xl p-4 text-center hover:glow-gold-strong transition-all group"
            >
              <action.icon className={`w-6 h-6 ${action.color} mx-auto mb-2 group-hover:scale-110 transition-transform`} />
              <p className="text-foreground text-xs font-medium">{action.label}</p>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
