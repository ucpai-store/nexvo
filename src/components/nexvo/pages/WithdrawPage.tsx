'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpCircle, AlertTriangle, Clock, CheckCircle2,
  XCircle, Landmark, Loader2, Info, RefreshCw
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useAppStore } from '@/stores/app-store';
import { formatRupiah } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { useT } from '@/lib/i18n';

interface Bank {
  id: string;
  bankName: string;
  accountNo: string;
  holderName: string;
  isPrimary: boolean;
}

interface Withdrawal {
  id: string;
  amount: number;
  fee: number;
  netAmount: number;
  bankName: string;
  accountNo: string;
  holderName: string;
  status: string;
  note: string;
  createdAt: string;
}

interface SystemSettings {
  [key: string]: string;
}

function getStatusBadge(status: string, t: (key: string) => string) {
  switch (status) {
    case 'success':
    case 'approved':
      return <Badge className="bg-emerald-400/10 text-emerald-400 border border-emerald-400/20 text-[10px]"><CheckCircle2 className="w-3 h-3 mr-0.5" />{t('dashboard.success')}</Badge>;
    case 'pending':
      return <Badge className="bg-yellow-400/10 text-yellow-400 border border-yellow-400/20 text-[10px]"><Clock className="w-3 h-3 mr-0.5" />{t('dashboard.pending')}</Badge>;
    case 'failed':
    case 'rejected':
      return <Badge className="bg-red-400/10 text-red-400 border border-red-400/20 text-[10px]"><XCircle className="w-3 h-3 mr-0.5" />{t('dashboard.failed')}</Badge>;
    default:
      return <Badge className="bg-white/5 text-muted-foreground text-[10px]">{status}</Badge>;
  }
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function isWorkingHours(t: (key: string) => string): { isWorking: boolean; message: string } {
  const now = new Date();
  const day = now.getDay();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const currentTime = hours * 60 + minutes;

  // Monday = 1, Friday = 5
  if (day === 0 || day === 6) {
    return { isWorking: false, message: t('withdraw.weekdaysOnly') };
  }
  if (currentTime < 8 * 60 || currentTime > 17 * 60) {
    return { isWorking: false, message: t('withdraw.hoursOnly') };
  }
  return { isWorking: true, message: '' };
}

export default function WithdrawPage() {
  const { token, user, hydrateUser } = useAuthStore();
  const { navigate } = useAppStore();
  const t = useT();
  const [banks, setBanks] = useState<Bank[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [settings, setSettings] = useState<SystemSettings>({});
  const [selectedBankId, setSelectedBankId] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const [bankRes, withdrawRes, settingsRes] = await Promise.all([
        fetch('/api/user/bank', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/withdraw', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/system'),
      ]);
      const bankData = await bankRes.json();
      const withdrawData = await withdrawRes.json();
      const settingsData = await settingsRes.json();

      if (bankData.success) {
        const bankList = bankData.data || [];
        setBanks(bankList);
        const primary = bankList.find((b: Bank) => b.isPrimary);
        if (primary) setSelectedBankId(primary.id);
      }
      if (withdrawData.success) setWithdrawals(withdrawData.data || []);
      if (settingsData.success) setSettings(settingsData.data || {});
    } catch {
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const numAmount = parseInt(amount.replace(/[^0-9]/g, '')) || 0;
  const feeRate = parseFloat(settings.withdraw_fee || '10') / 100;
  const minWithdraw = parseInt(settings.min_withdraw || '50000');
  const fee = Math.round(numAmount * feeRate);
  const netAmount = numAmount - fee;

  const workingHours = isWorkingHours(t);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedBankId) {
      toast({ title: 'Error', description: t('withdraw.selectBank'), variant: 'destructive' });
      return;
    }
    if (!numAmount || numAmount < minWithdraw) {
      toast({ title: 'Error', description: `Minimal withdraw ${formatRupiah(minWithdraw)}`, variant: 'destructive' });
      return;
    }
    if (numAmount > (user?.profitBalance || 0)) {
      toast({ title: 'Error', description: t('withdraw.insufficientProfit'), variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/withdraw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bankId: selectedBankId, amount: numAmount }),
      });
      const data = await res.json();

      if (data.success) {
        toast({ title: 'Berhasil', description: t('withdraw.withdrawSuccess') });
        setAmount('');
        await hydrateUser();
        fetchData();
      } else {
        toast({ title: 'Gagal', description: data.error || 'Withdraw gagal', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const formatAmountDisplay = (val: string) => {
    const num = val.replace(/[^0-9]/g, '');
    if (!num) return '';
    return parseInt(num).toLocaleString('id-ID');
  };

  const retry = () => {
    setError(null);
    setLoading(true);
    fetchData();
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="animate-pulse space-y-4">
          <div className="glass rounded-2xl p-6 h-64" />
          <div className="glass rounded-2xl p-6 h-48" />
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
          <h3 className="text-foreground font-semibold mb-1">{t('dashboard.loadFailed')}</h3>
          <p className="text-muted-foreground text-sm mb-6">{error}</p>
          <Button
            onClick={retry}
            className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('dashboard.tryAgain')}</Button>
        </div>
      </div>
    );
  }

  if (banks.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-8 sm:p-12 text-center"
        >
          <Landmark className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-foreground font-semibold mb-1">{t('withdraw.noBankYet')}</h3>
          <p className="text-muted-foreground text-sm mb-4">
            {t('withdraw.addBankFirst')}
          </p>
          <Button
            onClick={() => navigate('bank')}
            className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
          >
            <Landmark className="w-4 h-4 mr-2" />
            {t('withdraw.addBankBtn')}</Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-foreground text-xl font-bold">{t('withdraw.title')}</h1>
        <p className="text-muted-foreground text-sm">{t('withdraw.withdrawFunds')}</p>
      </div>

      {/* Working Hours Warning */}
      {!workingHours.isWorking && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-gold rounded-2xl p-4 flex items-center gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0" />
          <div>
            <p className="text-foreground text-sm font-medium">{t('withdraw.outsideHours')}</p>
            <p className="text-muted-foreground text-xs">{workingHours.message}</p>
          </div>
        </motion.div>
      )}

      {/* Withdraw Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass glow-gold rounded-2xl p-5 sm:p-6"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Bank Selection */}
          <div className="space-y-2">
            <Label className="text-foreground text-sm font-medium">{t('withdraw.bankAccount')}</Label>
            <Select value={selectedBankId} onValueChange={setSelectedBankId}>
              <SelectTrigger className="w-full h-12 bg-input/50 border-border/50 rounded-xl text-foreground">
                <SelectValue placeholder="Pilih rekening bank" />
              </SelectTrigger>
              <SelectContent className="glass-strong border-border/30">
                {banks.map((bank) => (
                  <SelectItem key={bank.id} value={bank.id}>
                    <div className="flex items-center gap-2">
                      <Landmark className="w-4 h-4 text-[#D4AF37]" />
                      <span>{bank.bankName}</span>
                      <span className="text-muted-foreground text-xs">({bank.accountNo.slice(-4)})</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedBankId && (
              <div className="glass rounded-xl p-3 text-xs text-muted-foreground space-y-1">
                {(() => {
                  const selectedBank = banks.find((b) => b.id === selectedBankId);
                  if (!selectedBank) return null;
                  return (
                    <>
                      <p><span className="text-foreground/60">Bank:</span> {selectedBank.bankName}</p>
                      <p><span className="text-foreground/60">No. Rek:</span> {selectedBank.accountNo}</p>
                      <p><span className="text-foreground/60">Atas Nama:</span> {selectedBank.holderName}</p>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label className="text-foreground text-sm font-medium">{t('withdraw.withdrawAmount')}</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">Rp</span>
              <Input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={amount ? formatAmountDisplay(amount) : ''}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9]/g, '');
                  setAmount(raw);
                }}
                className="pl-10 h-14 text-xl font-bold bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/30 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20"
              />
            </div>
            <p className="text-muted-foreground text-xs">
              Minimal: {formatRupiah(minWithdraw)} • Saldo Profit: {formatRupiah(user?.profitBalance || 0)}
            </p>
          </div>

          {/* Fee & Net */}
          {numAmount > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="glass rounded-xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t('withdraw.amount')}</span>
                <span className="text-foreground font-medium">{formatRupiah(numAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1">
                  {t('withdraw.adminFee')}
                  <Info className="w-3 h-3" />
                </span>
                <span className="text-red-400 font-medium">-{formatRupiah(fee)}</span>
              </div>
              <div className="border-t border-border/30 pt-2 flex items-center justify-between text-sm">
                <span className="text-foreground font-medium">{t('withdraw.received')}</span>
                <span className="text-emerald-400 font-bold text-base">{formatRupiah(netAmount)}</span>
              </div>
            </motion.div>
          )}

          {/* Submit */}
          <Button
            type="submit"
            disabled={submitting || !amount || !selectedBankId}
            className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm disabled:opacity-50"
          >
            {submitting ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {t('common.processing')}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <ArrowUpCircle className="w-4 h-4" />
                Withdraw {amount ? formatRupiah(numAmount) : ''}
              </div>
            )}
          </Button>
        </form>
      </motion.div>

      {/* Withdrawal History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass rounded-2xl p-5 sm:p-6"
      >
        <h3 className="text-foreground font-semibold text-sm sm:text-base mb-4">{t('withdraw.withdrawHistory')}</h3>

        {withdrawals.length > 0 ? (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {withdrawals.map((wd) => (
              <div key={wd.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors">
                <div className="w-9 h-9 rounded-xl bg-blue-400/10 flex items-center justify-center shrink-0">
                  <ArrowUpCircle className="w-4 h-4 text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-foreground text-sm font-medium">{t('withdraw.title')}</p>
                  <p className="text-muted-foreground text-xs">{wd.bankName} • {wd.accountNo.slice(-4)}</p>
                  <p className="text-muted-foreground text-xs">{formatDate(wd.createdAt)}</p>
                  {wd.note && (
                    <p className="text-muted-foreground text-xs mt-0.5 italic">{wd.note}</p>
                  )}
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <p className="text-blue-400 text-sm font-semibold">
                    {formatRupiah(wd.amount)}
                  </p>
                  <p className="text-muted-foreground text-[10px]">
                    Net: {formatRupiah(wd.netAmount)}
                  </p>
                  {getStatusBadge(wd.status, t)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Clock className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">{t('withdraw.noWithdrawHistory')}</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
