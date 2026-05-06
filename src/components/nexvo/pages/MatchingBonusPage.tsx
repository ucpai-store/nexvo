'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  GitCompare, ArrowLeft, ArrowRight, TrendingUp,
  AlertTriangle, RefreshCw, Award, Layers
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { formatRupiah } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { useT } from '@/lib/i18n';

interface LevelInfo {
  level: number;
  rate: number;
  leftOmzet: number;
  rightOmzet: number;
  matchedOmzet: number;
  amount: number;
}

interface MatchingInfo {
  leftOmzet: number;
  rightOmzet: number;
  matchedOmzet: number;
  potentialBonus: number;
  totalMatchingEarned: number;
  leftMemberCount: number;
  rightMemberCount: number;
  levels: LevelInfo[];
}

interface MatchingConfig {
  level1: number;
  level2: number;
  level3: number;
  level4: number;
  level5: number;
  isActive: boolean;
}

interface MatchingHistoryEntry {
  id: string;
  leftOmzet: number;
  rightOmzet: number;
  matchedOmzet: number;
  level: number;
  rate: number;
  amount: number;
  status: string;
  createdAt: string;
}

interface MatchingData {
  matchingInfo: MatchingInfo;
  config: MatchingConfig;
  history: MatchingHistoryEntry[];
  totals: {
    totalAmount: number;
    totalMatchedOmzet: number;
    totalRecords: number;
  };
}

export default function MatchingBonusPage() {
  const { token } = useAuthStore();
  const t = useT();
  const [data, setData] = useState<MatchingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/matching-bonus', {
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
      const res = await fetch('/api/matching-bonus', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: t('common.success'), description: json.message || t('matching.claimSuccess') });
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
          <h3 className="text-foreground font-semibold mb-1">{t('matching.loadFailed')}</h3>
          <p className="text-muted-foreground text-sm mb-6">{error}</p>
          <Button
            onClick={retry}
            className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('matching.tryAgain')}
          </Button>
        </div>
      </div>
    );
  }

  const info = data?.matchingInfo;
  const config = data?.config;
  const isWeakerLeft = (info?.leftOmzet ?? 0) <= (info?.rightOmzet ?? 0);
  const hasPotential = (info?.potentialBonus ?? 0) > 0;

  const levelColors = [
    'text-[#D4AF37]',
    'text-blue-400',
    'text-emerald-400',
    'text-purple-400',
    'text-rose-400',
  ];
  const levelBgs = [
    'bg-[#D4AF37]/10',
    'bg-blue-400/10',
    'bg-emerald-400/10',
    'bg-purple-400/10',
    'bg-rose-400/10',
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-foreground text-xl font-bold">{t('matching.title')}</h1>
        <p className="text-muted-foreground text-sm">{t('matching.subtitle')}</p>
      </div>

      {/* Binary Tree Visualization */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-gold glow-gold rounded-2xl p-6 sm:p-8 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-[#D4AF37]/5 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-40 h-40 rounded-full bg-[#1E3A5F]/10 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gold-gradient flex items-center justify-center glow-gold animate-float">
              <GitCompare className="w-6 h-6 text-[#070B14]" />
            </div>
            <div>
              <h2 className="text-foreground font-semibold">{t('matching.binaryTree')}</h2>
              <p className="text-muted-foreground text-xs">{t('matching.matchedOmzet')}: {formatRupiah(info?.matchedOmzet ?? 0)}</p>
            </div>
          </div>

          {/* Left / Right Display */}
          <div className="grid grid-cols-2 gap-4">
            {/* Left Leg */}
            <div className={`rounded-xl p-4 border transition-all ${isWeakerLeft ? 'border-[#D4AF37]/40 bg-[#D4AF37]/5' : 'border-border bg-white/[0.02]'}`}>
              <div className="flex items-center gap-2 mb-2">
                <ArrowLeft className={`w-4 h-4 ${isWeakerLeft ? 'text-[#D4AF37]' : 'text-foreground/50'}`} />
                <span className={`text-sm font-medium ${isWeakerLeft ? 'text-[#D4AF37]' : 'text-foreground/70'}`}>
                  {t('matching.leftLeg')}
                </span>
                {isWeakerLeft && (
                  <Badge className="bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20 border text-[9px] px-1.5 py-0">
                    {t('matching.weakerLeg')}
                  </Badge>
                )}
              </div>
              <p className="text-foreground text-lg font-bold">{formatRupiah(info?.leftOmzet ?? 0)}</p>
              <p className="text-muted-foreground text-xs">{info?.leftMemberCount ?? 0} {t('matching.members')}</p>
            </div>

            {/* Right Leg */}
            <div className={`rounded-xl p-4 border transition-all ${!isWeakerLeft ? 'border-[#D4AF37]/40 bg-[#D4AF37]/5' : 'border-border bg-white/[0.02]'}`}>
              <div className="flex items-center gap-2 mb-2">
                <ArrowRight className={`w-4 h-4 ${!isWeakerLeft ? 'text-[#D4AF37]' : 'text-foreground/50'}`} />
                <span className={`text-sm font-medium ${!isWeakerLeft ? 'text-[#D4AF37]' : 'text-foreground/70'}`}>
                  {t('matching.rightLeg')}
                </span>
                {!isWeakerLeft && (
                  <Badge className="bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20 border text-[9px] px-1.5 py-0">
                    {t('matching.weakerLeg')}
                  </Badge>
                )}
              </div>
              <p className="text-foreground text-lg font-bold">{formatRupiah(info?.rightOmzet ?? 0)}</p>
              <p className="text-muted-foreground text-xs">{info?.rightMemberCount ?? 0} {t('matching.members')}</p>
            </div>
          </div>

          {/* Potential Bonus */}
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-between">
            <span className="text-muted-foreground text-sm">{t('matching.potentialBonus')}</span>
            <span className="text-emerald-400 text-lg font-bold">{formatRupiah(info?.potentialBonus ?? 0)}</span>
          </div>

          {/* Claim Button */}
          <div className="mt-4">
            {hasPotential ? (
              <Button
                onClick={handleClaim}
                disabled={claiming}
                className="w-full bg-gold-gradient text-[#070B14] font-bold rounded-xl hover:opacity-90 glow-gold h-12 text-sm"
              >
                {claiming ? (
                  <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />{t('matching.claiming')}</>
                ) : (
                  <><GitCompare className="w-4 h-4 mr-2" />{t('matching.claimMatching')}</>
                )}
              </Button>
            ) : (
              <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                <AlertTriangle className="w-5 h-5 text-yellow-400" />
                <span className="text-yellow-400 text-sm font-medium">{t('matching.noBonus')}</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Level Rates */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="glass rounded-2xl p-5 sm:p-6"
      >
        <h3 className="text-foreground font-semibold text-sm mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#D4AF37]" />
          {t('matching.levelRates')}
        </h3>

        <div className="space-y-3">
          {info?.levels?.map((lvl, i) => (
            <div key={lvl.level} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02]">
              <div className={`w-9 h-9 rounded-xl ${levelBgs[i]} flex items-center justify-center shrink-0`}>
                <Award className={`w-4 h-4 ${levelColors[i]}`} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-foreground text-sm font-medium">
                    {t('matching.level')} {lvl.level}
                  </p>
                  <Badge className={`${levelBgs[i]} ${levelColors[i]} border-0 text-xs font-bold`}>
                    {lvl.rate}%
                  </Badge>
                </div>
                <p className="text-muted-foreground text-xs">
                  {formatRupiah(lvl.matchedOmzet)} × {lvl.rate}% = <span className={levelColors[i]}>{formatRupiah(lvl.amount)}</span>
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className={`text-sm font-bold ${lvl.amount > 0 ? 'text-emerald-400' : 'text-muted-foreground'}`}>
                  {formatRupiah(lvl.amount)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass glow-gold rounded-2xl p-4 flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-400">{formatRupiah(data?.totals?.totalAmount ?? info?.totalMatchingEarned ?? 0)}</p>
            <p className="text-muted-foreground text-xs">{t('matching.totalEarned')}</p>
          </div>
        </motion.div>
      </div>

      {/* Matching History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="glass rounded-2xl p-5 sm:p-6"
      >
        <h3 className="text-foreground font-semibold text-sm mb-4 flex items-center gap-2">
          <GitCompare className="w-4 h-4 text-[#D4AF37]" />
          {t('matching.matchingHistory')}
        </h3>

        {data?.history && data.history.length > 0 ? (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {data.history.map((entry) => (
              <div key={entry.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors">
                <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5 text-[#D4AF37]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-foreground text-sm font-medium">
                      {t('matching.level')} {entry.level}
                    </p>
                    <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 border text-[10px] px-1.5 py-0">
                      {entry.rate}%
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {formatRupiah(entry.matchedOmzet)} × {entry.rate}%
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-emerald-400 text-sm font-bold">{formatRupiah(entry.amount)}</p>
                  <p className="text-muted-foreground text-[10px]">
                    {new Date(entry.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <GitCompare className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">{t('matching.noHistory')}</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
