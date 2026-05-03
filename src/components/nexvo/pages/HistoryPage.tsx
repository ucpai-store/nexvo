'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  History, ArrowDownCircle, ArrowUpCircle, ShoppingBag,
  TrendingUp, Clock, Filter, AlertTriangle, RefreshCw
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { formatRupiah } from '@/lib/auth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';

interface Deposit {
  id: string;
  amount: number;
  status: string;
  note: string;
  createdAt: string;
  _type: 'deposit';
}

interface Withdrawal {
  id: string;
  amount: number;
  fee: number;
  netAmount: number;
  bankName: string;
  status: string;
  note: string;
  createdAt: string;
  _type: 'withdraw';
}

type Transaction = Deposit | Withdrawal;

function getStatusConfig(status: string) {
  switch (status) {
    case 'success':
    case 'approved':
      return { label: 'Berhasil', color: 'text-emerald-400', bg: 'bg-emerald-400/10' };
    case 'pending':
      return { label: 'Pending', color: 'text-yellow-400', bg: 'bg-yellow-400/10' };
    case 'failed':
    case 'rejected':
      return { label: 'Gagal', color: 'text-red-400', bg: 'bg-red-400/10' };
    default:
      return { label: status, color: 'text-muted-foreground', bg: 'bg-white/5' };
  }
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function TransactionItem({ tx }: { tx: Transaction }) {
  const isDeposit = tx._type === 'deposit';
  const statusCfg = getStatusConfig(tx.status);

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
        isDeposit ? 'bg-emerald-400/10' : 'bg-blue-400/10'
      }`}>
        {isDeposit ? (
          <ArrowDownCircle className="w-5 h-5 text-emerald-400" />
        ) : (
          <ArrowUpCircle className="w-5 h-5 text-blue-400" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="text-foreground text-sm font-medium">
            {isDeposit ? 'Deposit' : 'Withdraw'}
          </p>
          <span className={`text-[10px] font-medium ${statusCfg.color} ${statusCfg.bg} px-1.5 py-0.5 rounded-full`}>
            {statusCfg.label}
          </span>
        </div>
        <p className="text-muted-foreground text-xs">{formatDate(tx.createdAt)}</p>
        {tx.note && (
          <p className="text-muted-foreground text-xs mt-0.5 italic">{tx.note}</p>
        )}
      </div>
      <div className="text-right shrink-0">
        <p className={`text-sm font-semibold ${isDeposit ? 'text-emerald-400' : 'text-blue-400'}`}>
          {isDeposit ? '+' : '-'}{formatRupiah(tx.amount)}
        </p>
        {!isDeposit && 'fee' in tx && tx.fee > 0 && (
          <p className="text-muted-foreground text-[10px]">
            Fee: {formatRupiah(tx.fee)}
          </p>
        )}
      </div>
    </motion.div>
  );
}

export default function HistoryPage() {
  const { token } = useAuthStore();
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const [depositRes, withdrawRes] = await Promise.all([
        fetch('/api/deposit', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/withdraw', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const depositData = await depositRes.json();
      const withdrawData = await withdrawRes.json();

      if (depositData.success) {
        setDeposits((depositData.data || []).map((d: Deposit) => ({ ...d, _type: 'deposit' as const })));
      }
      if (withdrawData.success) {
        setWithdrawals((withdrawData.data || []).map((w: Withdrawal) => ({ ...w, _type: 'withdraw' as const })));
      }
    } catch {
      setError('Gagal memuat riwayat transaksi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const allTransactions: Transaction[] = [
    ...deposits,
    ...withdrawals,
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filteredTransactions = activeTab === 'all'
    ? allTransactions
    : activeTab === 'deposit'
    ? deposits
    : withdrawals;

  // Stats
  const totalDeposit = deposits.filter((d) => d.status === 'success' || d.status === 'approved').reduce((acc, d) => acc + d.amount, 0);
  const totalWithdraw = withdrawals.filter((w) => w.status === 'success' || w.status === 'approved').reduce((acc, w) => acc + w.amount, 0);

  const retry = () => {
    setError(null);
    setLoading(true);
    fetchData();
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="animate-pulse space-y-4">
          <div className="glass rounded-2xl p-6 h-20" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass rounded-2xl p-4 h-16" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="glass glow-gold rounded-2xl p-8 sm:p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7 text-red-400" />
          </div>
          <h3 className="text-foreground font-semibold mb-1">Gagal Memuat Data</h3>
          <p className="text-muted-foreground text-sm mb-6">{error}</p>
          <Button
            onClick={retry}
            className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Coba Lagi
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-foreground text-xl font-bold">Riwayat Transaksi</h1>
        <p className="text-muted-foreground text-sm">Semua riwayat transaksi Anda</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass glow-gold rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <ArrowDownCircle className="w-4 h-4 text-emerald-400" />
            <span className="text-muted-foreground text-xs">Total Deposit</span>
          </div>
          <p className="text-emerald-400 font-bold text-lg">{formatRupiah(totalDeposit)}</p>
        </div>
        <div className="glass glow-gold rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <ArrowUpCircle className="w-4 h-4 text-blue-400" />
            <span className="text-muted-foreground text-xs">Total Withdraw</span>
          </div>
          <p className="text-blue-400 font-bold text-lg">{formatRupiah(totalWithdraw)}</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="glass rounded-xl p-1 h-auto">
          <TabsTrigger value="all" className="rounded-lg text-xs px-3 py-2 data-[state=active]:bg-gold-gradient data-[state=active]:text-[#070B14] data-[state=active]:font-semibold">
            Semua
          </TabsTrigger>
          <TabsTrigger value="deposit" className="rounded-lg text-xs px-3 py-2 data-[state=active]:bg-gold-gradient data-[state=active]:text-[#070B14] data-[state=active]:font-semibold">
            Deposit
          </TabsTrigger>
          <TabsTrigger value="withdraw" className="rounded-lg text-xs px-3 py-2 data-[state=active]:bg-gold-gradient data-[state=active]:text-[#070B14] data-[state=active]:font-semibold">
            Withdraw
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          {filteredTransactions.length > 0 ? (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
              {filteredTransactions.map((tx) => (
                <TransactionItem key={tx.id} tx={tx} />
              ))}
            </div>
          ) : (
            <div className="glass rounded-2xl p-8 text-center">
              <History className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-muted-foreground text-sm">Belum ada transaksi</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
