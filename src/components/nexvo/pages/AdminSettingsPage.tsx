'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Settings, Save, Loader2, AlertTriangle, Info,
  Clock, DollarSign, Users, Percent, Shield
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

/* ───────── Settings Config ───────── */
interface SettingField {
  key: string;
  label: string;
  type: 'number' | 'text';
  placeholder: string;
  icon: React.ElementType;
  group: string;
  warning?: string;
  suffix?: string;
}

const settingFields: SettingField[] = [
  { key: 'min_withdraw', label: 'Minimal Withdraw', type: 'number', placeholder: '50000', icon: DollarSign, group: 'Keuangan', suffix: 'Rp' },
  { key: 'withdraw_fee', label: 'Fee Withdraw', type: 'number', placeholder: '5000', icon: DollarSign, group: 'Keuangan', suffix: 'Rp' },
  { key: 'referral_bonus', label: 'Bonus Referral', type: 'number', placeholder: '25000', icon: Users, group: 'Keuangan', suffix: 'Rp' },
  { key: 'cashback_percent', label: 'Persentase Cashback', type: 'number', placeholder: '5', icon: Percent, group: 'Keuangan', suffix: '%' },
  { key: 'work_start_hour', label: 'Jam Mulai Kerja', type: 'number', placeholder: '8', icon: Clock, group: 'Operasional', suffix: 'WIB' },
  { key: 'work_end_hour', label: 'Jam Selesai Kerja', type: 'number', placeholder: '22', icon: Clock, group: 'Operasional', suffix: 'WIB' },
  { key: 'total_members', label: 'Total Member (display)', type: 'text', placeholder: '1250', icon: Users, group: 'Display' },
  { key: 'total_transactions', label: 'Total Transaksi (display)', type: 'text', placeholder: '8500', icon: DollarSign, group: 'Display' },
  { key: 'uptime', label: 'Uptime (display)', type: 'text', placeholder: '99.9', icon: Shield, group: 'Display', suffix: '%' },
  { key: 'satisfaction', label: 'Kepuasan (display)', type: 'text', placeholder: '98', icon: Percent, group: 'Display', suffix: '%' },
];

/* ═══════════════════════════════════════════
   ADMIN SETTINGS PAGE
   ═══════════════════════════════════════════ */
export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [savingAll, setSavingAll] = useState(false);
  const { adminToken } = useAuthStore();
  const { toast } = useToast();

  useEffect(() => {
    if (!adminToken) return;
    fetch('/api/admin/settings', { headers: { Authorization: `Bearer ${adminToken}` } })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          const map: Record<string, string> = {};
          (res.data as Record<string, string>[]).forEach((s) => { map[s.key] = s.value; });
          setSettings(map);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [adminToken]);

  const handleSaveOne = async (key: string) => {
    setSaving((p) => ({ ...p, [key]: true }));
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ key, value: settings[key] || '' }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: `${settingFields.find((f) => f.key === key)?.label || key} disimpan` });
      } else {
        toast({ title: 'Gagal menyimpan', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setSaving((p) => ({ ...p, [key]: false }));
    }
  };

  const handleSaveAll = async () => {
    setSavingAll(true);
    try {
      for (const [key, value] of Object.entries(settings)) {
        await fetch('/api/admin/settings', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ key, value }),
        });
      }
      toast({ title: 'Semua pengaturan disimpan' });
    } catch {
      toast({ title: 'Gagal menyimpan beberapa pengaturan', variant: 'destructive' });
    } finally {
      setSavingAll(false);
    }
  };

  const groups = [...new Set(settingFields.map((f) => f.group))];

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-10 w-64 mb-6" />
        <div className="space-y-6 max-w-2xl">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gold-gradient">Pengaturan Sistem</h1>
          <p className="text-muted-foreground text-sm">Kelola pengaturan dan konfigurasi sistem</p>
        </div>
        <Button
          onClick={handleSaveAll}
          disabled={savingAll}
          className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
        >
          {savingAll ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          Simpan Semua
        </Button>
      </motion.div>

      <div className="max-w-2xl space-y-6">
        {groups.map((group, gi) => (
          <motion.div
            key={group}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: gi * 0.1 }}
            className="glass glow-gold rounded-2xl p-5 sm:p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <Settings className="w-5 h-5 text-[#D4AF37]" />
              <h3 className="text-foreground font-semibold">{group}</h3>
            </div>

            <div className="space-y-4">
              {settingFields
                .filter((f) => f.group === group)
                .map((field) => (
                  <div key={field.key}>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center shrink-0">
                        <field.icon className="w-4 h-4 text-[#D4AF37]" />
                      </div>
                      <div className="flex-1">
                        <Label className="text-muted-foreground text-xs mb-1 block">{field.label}</Label>
                        <div className="flex items-center gap-2">
                          <div className="relative flex-1">
                            <Input
                              type={field.type}
                              value={settings[field.key] || ''}
                              onChange={(e) =>
                                setSettings((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              placeholder={field.placeholder}
                              className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground pr-12"
                            />
                            {field.suffix && (
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">
                                {field.suffix}
                              </span>
                            )}
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleSaveOne(field.key)}
                            disabled={saving[field.key]}
                            className="rounded-xl bg-[#D4AF37]/10 text-[#D4AF37] hover:bg-[#D4AF37]/20 border-0 h-9 px-3"
                          >
                            {saving[field.key] ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                    {field.warning && (
                      <div className="flex items-start gap-2 mt-2 ml-12">
                        <AlertTriangle className="w-3.5 h-3.5 text-yellow-400 mt-0.5 shrink-0" />
                        <p className="text-yellow-400/70 text-xs">{field.warning}</p>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </motion.div>
        ))}

        {/* Critical Warning */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: groups.length * 0.1 }}
          className="glass rounded-2xl p-5 border border-yellow-500/20"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-yellow-400 font-semibold text-sm mb-1">Perhatian</h4>
              <ul className="text-yellow-400/70 text-xs space-y-1">
                <li>• Perubahan pengaturan keuangan akan langsung berlaku untuk transaksi baru</li>
                <li>• Pengaturan &quot;display&quot; hanya mengubah tampilan di homepage, bukan data asli</li>
                <li>• Fee withdraw yang terlalu tinggi dapat mengurangi minat pengguna</li>
                <li>• Jam kerja mempengaruhi proses otomatis deposit dan withdrawal</li>
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
