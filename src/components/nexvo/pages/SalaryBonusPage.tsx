'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Banknote, CheckCircle2, XCircle, TrendingUp,
  Calendar, AlertTriangle, RefreshCw, Clock, Award
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { formatRupiah } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { useT } from '@/lib/i18n';

interface EligibilityInfo {
  directRefs: number;
  groupOmzet: number;
  minDirectRefs: number;
  minGroupOmzet: number;
  salaryAmount: number;
  isEligible: boolean;
  isActive: boolean;
  refProgress: number;
  omzetProgress: number;
}

interface SalaryBonusEntry {
  id: string;
  weekNumber: number;
  year: number;
  amount: number;
  directRefs: number;
  groupOmzet: number;
  status: string;
  createdAt: string;
}

interface SalaryData {
  eligibility: EligibilityInfo;
  salaryBonuses: SalaryBonusEntry[];
  totalSalaryEarned: number;
  canClaim: boolean;
  alreadyClaimedThisWeek: boolean;
  currentWeek: number;
  currentYear: number;
}

export default function SalaryBonusPage() {
  const { token } = useAuthStore();
  const t = useT();
  const [data, setData] = useState<SalaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/salary-bonus', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        setError(json.error || t('common.error'));
      }
    } catch {
      setError(t('common.networkError'));
    } finally {
      setLoading(false);
    }
  }, [token, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleClaim = async () => {
    if (!token || claiming) return;
    setClaiming(true);
    try {
      const res = await fetch('/api/salary-bonus', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: t('common.success'), description: t('salary.claimSuccess') });
        fetchData();
      } else {
        toast({
          title: t('common.error'),
          description: json.message || json.error || t('common.operationFailed'),
          variant: 'destructive',
        });
      }
    } catch {
      toast({ title: t('common.error'), description: t('common.networkError'), variant: 'destructive' });
    } finally {
      setClaiming(false);
    }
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
          <div className="glass rounded-2xl p-6 h-48" />
          <div className="glass rounded-2xl p-6 h-32" />
          <div className="glass rounded-2xl p-6 h-32" />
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
          <h3 className="text-foreground font-semibold mb-1">{t('salary.loadFailed')}</h3>
          <p className="text-muted-foreground text-sm mb-6">{error}</p>
          <Button
            onClick={retry}
            className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('salary.tryAgain')}
          </Button>
        </div>
      </div>
    );
  }

  const eligibility = data?.eligibility;
  const isEligible = eligibility?.isEligible ?? false;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-foreground text-xl font-bold">{t('salary.title')}</h1>
        <p className="text-muted-foreground text-sm">{t('salary.subtitle')}</p>
      </div>

      {/* Eligibility Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`glass-gold glow-gold rounded-2xl p-6 sm:p-8 relative overflow-hidden ${isEligible ? 'glow-gold' : ''}`}
      >
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-[#D4AF37]/5 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-40 h-40 rounded-full bg-[#1E3A5F]/10 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gold-gradient flex items-center justify-center glow-gold animate-float">
                <Banknote className="w-6 h-6 text-[#070B14]" />
              </div>
              <div>
                <h2 className="text-foreground font-semibold">{t('salary.eligibility')}</h2>
                <p className="text-muted-foreground text-xs">{t('salary.salaryAmount')}: {formatRupiah(eligibility?.salaryAmount || 0)}{t('salary.perWeek')}</p>
              </div>
            </div>
            <Badge className={`${isEligible ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'} border text-xs font-bold px-3 py-1`}>
              {isEligible ? (
                <><CheckCircle2 className="w-3 h-3 mr-1" />{t('salary.eligible')}</>
              ) : (
                <><XCircle className="w-3 h-3 mr-1" />{t('salary.notEligible')}</>
              )}
            </Badge>
          </div>

          {/* Progress Bars */}
          <div className="space-y-4">
            {/* Direct Referrals Progress */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-foreground text-sm font-medium">{t('salary.directRefs')}</span>
                <span className="text-muted-foreground text-xs">
                  {eligibility?.directRefs ?? 0} / {eligibility?.minDirectRefs ?? 10}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-white/5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(eligibility?.refProgress ?? 0, 100)}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`h-full rounded-full ${(eligibility?.refProgress ?? 0) >= 100 ? 'bg-emerald-400' : 'bg-[#D4AF37]'}`}
                />
              </div>
            </div>

            {/* Group Omzet Progress */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-foreground text-sm font-medium">{t('salary.groupOmzet')}</span>
                <span className="text-muted-foreground text-xs">
                  {formatRupiah(eligibility?.groupOmzet ?? 0)} / {formatRupiah(eligibility?.minGroupOmzet ?? 1000000)}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-white/5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(eligibility?.omzetProgress ?? 0, 100)}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`h-full rounded-full ${(eligibility?.omzetProgress ?? 0) >= 100 ? 'bg-emerald-400' : 'bg-[#D4AF37]'}`}
                />
              </div>
            </div>
          </div>

          {/* Claim Button */}
          <div className="mt-6">
            {data?.alreadyClaimedThisWeek ? (
              <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span className="text-emerald-400 text-sm font-medium">{t('salary.alreadyClaimed')}</span>
              </div>
            ) : isEligible ? (
              <Button
                onClick={handleClaim}
                disabled={claiming}
                className="w-full bg-gold-gradient text-[#070B14] font-bold rounded-xl hover:opacity-90 glow-gold h-12 text-sm"
              >
                {claiming ? (
                  <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />{t('salary.claiming')}</>
                ) : (
                  <><Banknote className="w-4 h-4 mr-2" />{t('salary.claimSalary')}</>
                )}
              </Button>
            ) : (
              <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                <XCircle className="w-5 h-5 text-yellow-400" />
                <span className="text-yellow-400 text-sm font-medium">{t('salary.notEligibleMsg')}</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass glow-gold rounded-2xl p-4 text-center"
        >
          <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center mx-auto mb-2">
            <TrendingUp className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <p className="text-2xl font-bold text-emerald-400">{formatRupiah(data?.totalSalaryEarned || 0)}</p>
          <p className="text-muted-foreground text-xs">{t('salary.totalEarned')}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass glow-gold rounded-2xl p-4 text-center"
        >
          <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center mx-auto mb-2">
            <Clock className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <p className="text-foreground text-sm font-medium">
            {data?.salaryBonuses && data.salaryBonuses.length > 0
              ? new Date(data.salaryBonuses[0].createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
              : t('salary.neverClaimed')}
          </p>
          <p className="text-muted-foreground text-xs">{t('salary.lastClaimed')}</p>
        </motion.div>
      </div>

      {/* Salary History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="glass rounded-2xl p-5 sm:p-6"
      >
        <h3 className="text-foreground font-semibold text-sm mb-4 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#D4AF37]" />
          {t('salary.salaryHistory')}
        </h3>

        {data?.salaryBonuses && data.salaryBonuses.length > 0 ? (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {data.salaryBonuses.map((bonus, i) => (
              <div key={bonus.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors">
                <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5 text-[#D4AF37]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-foreground text-sm font-medium">
                      {t('salary.weekNumber')} {bonus.weekNumber}/{bonus.year}
                    </p>
                    <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 border text-[10px] px-1.5 py-0">
                      {t('salary.paid')}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {t('salary.directRefs')}: {bonus.directRefs} | {t('salary.groupOmzet')}: {formatRupiah(bonus.groupOmzet)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-emerald-400 text-sm font-bold">{formatRupiah(bonus.amount)}</p>
                  <p className="text-muted-foreground text-[10px]">
                    {new Date(bonus.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Calendar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">{t('salary.noHistory')}</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
