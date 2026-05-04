'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Key, Plus, Trash2, Loader2, Copy, CheckCircle2,
  AlertTriangle, ShieldCheck, ShieldOff, Clock, Calendar,
  Eye, EyeOff, Smartphone, MessageSquare, Bell, BellOff,
  Settings2, Save, Bot, BookOpen, ChevronDown, ChevronUp
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

/* ───────── Types ───────── */
interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
}

interface GeneratedKey extends ApiKeyItem {
  key: string; // full raw key — only available once
}

/* ═══════════════════════════════════════════
   ADMIN API KEY PAGE
   ═══════════════════════════════════════════ */
export default function AdminApiKeyPage() {
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<GeneratedKey | null>(null);
  const [keyCopied, setKeyCopied] = useState(false);
  const [keyVisible, setKeyVisible] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const { adminToken } = useAuthStore();
  const { toast } = useToast();

  // Bot Configuration State
  const [botConfig, setBotConfig] = useState({
    bot_whatsapp_number: '',
    bot_admin_number: '',
    bot_notify_deposit: true,
    bot_notify_withdraw: true,
    bot_notify_register: true,
  });
  const [savingBot, setSavingBot] = useState(false);
  const [showApiDocs, setShowApiDocs] = useState(false);

  /* ─── Fetch API Keys ─── */
  const fetchKeys = useCallback(() => {
    if (!adminToken) return;
    fetch('/api/admin/api-keys', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setApiKeys(res.data);
      })
      .catch(() => {
        toast({ title: 'Gagal memuat API keys', variant: 'destructive' });
      })
      .finally(() => setLoading(false));
  }, [adminToken, toast]);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  /* ─── Fetch Bot Config ─── */
  const fetchBotConfig = useCallback(() => {
    if (!adminToken) return;
    fetch('/api/bot/config', {
      headers: { 'x-api-key': 'admin-panel', Authorization: `Bearer ${adminToken}` },
    })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setBotConfig({
            bot_whatsapp_number: res.data.botWhatsappNumber || '',
            bot_admin_number: res.data.botAdminNumber || '',
            bot_notify_deposit: res.data.botNotifyDeposit !== false,
            bot_notify_withdraw: res.data.botNotifyWithdraw !== false,
            bot_notify_register: res.data.botNotifyRegister !== false,
          });
        }
      })
      .catch(() => {});
  }, [adminToken]);

  useEffect(() => {
    fetchBotConfig();
  }, [fetchBotConfig]);

  /* ─── Save Bot Config ─── */
  const handleSaveBotConfig = async () => {
    setSavingBot(true);
    try {
      const res = await fetch('/api/admin/bot-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(botConfig),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: 'Konfigurasi bot berhasil disimpan!' });
      } else {
        toast({ title: 'Gagal menyimpan', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setSavingBot(false);
    }
  };

  /* ─── Generate New Key ─── */
  const handleGenerate = async () => {
    if (!keyName.trim()) {
      toast({ title: 'Nama API key wajib diisi', variant: 'destructive' });
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/admin/api-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ name: keyName.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setGeneratedKey(data.data);
        setKeyCopied(false);
        setKeyVisible(false);
        setKeyName('');
        fetchKeys();
      } else {
        toast({ title: 'Gagal', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setGenerating(false);
    }
  };

  /* ─── Toggle Active/Inactive ─── */
  const handleToggle = async (id: string, currentActive: boolean) => {
    setTogglingId(id);
    try {
      const res = await fetch('/api/admin/api-keys', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id, isActive: !currentActive }),
      });
      const data = await res.json();
      if (data.success) {
        toast({
          title: currentActive ? 'API key dinonaktifkan' : 'API key diaktifkan',
        });
        fetchKeys();
      } else {
        toast({ title: 'Gagal', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setTogglingId(null);
    }
  };

  /* ─── Delete Key ─── */
  const handleDelete = async () => {
    if (!deleteId || !adminToken) return;
    setDeleting(true);
    try {
      const res = await fetch('/api/admin/api-keys', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id: deleteId }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: 'API key berhasil dihapus' });
        setApiKeys((prev) => prev.filter((k) => k.id !== deleteId));
        setDeleteId(null);
      } else {
        toast({ title: 'Gagal menghapus', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setDeleting(false);
    }
  };

  /* ─── Copy Key ─── */
  const handleCopyKey = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setKeyCopied(true);
      toast({ title: 'API key berhasil disalin!' });
      setTimeout(() => setKeyCopied(false), 3000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = key;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setKeyCopied(true);
      toast({ title: 'API key berhasil disalin!' });
      setTimeout(() => setKeyCopied(false), 3000);
    }
  };

  /* ─── Format date helper ─── */
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Belum pernah';
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  /* ─── Loading skeleton ─── */
  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Skeleton className="h-8 w-48 rounded-xl mb-2" />
            <Skeleton className="h-4 w-72 rounded-lg" />
          </div>
          <Skeleton className="h-10 w-36 rounded-xl" />
        </div>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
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
          <h1 className="text-2xl sm:text-3xl font-bold text-gold-gradient">API Keys</h1>
          <p className="text-muted-foreground text-sm">Kelola API key & konfigurasi WhatsApp bot</p>
        </div>
        <Button
          onClick={() => {
            setKeyName('');
            setGeneratedKey(null);
            setGenerateOpen(true);
          }}
          className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
        >
          <Plus className="w-4 h-4 mr-2" />
          Generate Key
        </Button>
      </motion.div>

      {/* ═══ WhatsApp Bot Configuration ═══ */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass glow-gold rounded-2xl p-5 sm:p-6 mb-6"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
            <Bot className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-foreground font-semibold text-base">Konfigurasi WhatsApp Bot</h2>
            <p className="text-muted-foreground text-xs">Atur bot WhatsApp untuk OTP otomatis & notifikasi deposit/withdraw</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
          {/* Bot WhatsApp Number */}
          <div>
            <Label className="text-muted-foreground text-xs flex items-center gap-1.5">
              <Smartphone className="w-3 h-3" />
              Nomor WhatsApp Bot
            </Label>
            <Input
              value={botConfig.bot_whatsapp_number}
              onChange={(e) => setBotConfig({ ...botConfig, bot_whatsapp_number: e.target.value })}
              placeholder="6281234567890"
              className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1 font-mono text-sm"
            />
            <p className="text-muted-foreground text-[10px] mt-1">Nomor bot yang terkoneksi dengan API key</p>
          </div>

          {/* Admin WhatsApp Number */}
          <div>
            <Label className="text-muted-foreground text-xs flex items-center gap-1.5">
              <MessageSquare className="w-3 h-3" />
              Nomor WhatsApp Admin
            </Label>
            <Input
              value={botConfig.bot_admin_number}
              onChange={(e) => setBotConfig({ ...botConfig, bot_admin_number: e.target.value })}
              placeholder="6281234567890"
              className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1 font-mono text-sm"
            />
            <p className="text-muted-foreground text-[10px] mt-1">Nomor admin untuk menerima notifikasi persetujuan</p>
          </div>
        </div>

        {/* Notification Toggles */}
        <div className="space-y-3 mb-5">
          <h3 className="text-muted-foreground text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
            <Bell className="w-3 h-3" />
            Notifikasi Bot
          </h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="glass rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {botConfig.bot_notify_deposit ? (
                  <Bell className="w-4 h-4 text-emerald-400" />
                ) : (
                  <BellOff className="w-4 h-4 text-muted-foreground" />
                )}
                <div>
                  <p className="text-foreground text-xs font-medium">Deposit Baru</p>
                  <p className="text-muted-foreground text-[10px]">Notif ke admin saat ada deposit</p>
                </div>
              </div>
              <Switch
                checked={botConfig.bot_notify_deposit}
                onCheckedChange={(v) => setBotConfig({ ...botConfig, bot_notify_deposit: v })}
              />
            </div>

            <div className="glass rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {botConfig.bot_notify_withdraw ? (
                  <Bell className="w-4 h-4 text-emerald-400" />
                ) : (
                  <BellOff className="w-4 h-4 text-muted-foreground" />
                )}
                <div>
                  <p className="text-foreground text-xs font-medium">Withdraw Baru</p>
                  <p className="text-muted-foreground text-[10px]">Notif ke admin saat ada withdraw</p>
                </div>
              </div>
              <Switch
                checked={botConfig.bot_notify_withdraw}
                onCheckedChange={(v) => setBotConfig({ ...botConfig, bot_notify_withdraw: v })}
              />
            </div>

            <div className="glass rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {botConfig.bot_notify_register ? (
                  <Bell className="w-4 h-4 text-emerald-400" />
                ) : (
                  <BellOff className="w-4 h-4 text-muted-foreground" />
                )}
                <div>
                  <p className="text-foreground text-xs font-medium">Registrasi Baru</p>
                  <p className="text-muted-foreground text-[10px]">Notif saat ada user baru</p>
                </div>
              </div>
              <Switch
                checked={botConfig.bot_notify_register}
                onCheckedChange={(v) => setBotConfig({ ...botConfig, bot_notify_register: v })}
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-between">
          <Button
            onClick={handleSaveBotConfig}
            disabled={savingBot}
            className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
          >
            {savingBot ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            Simpan Konfigurasi Bot
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowApiDocs(!showApiDocs)}
            className="rounded-xl border-[#D4AF37]/20 text-foreground text-xs"
          >
            <BookOpen className="w-3.5 h-3.5 mr-1.5" />
            API Docs
            {showApiDocs ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />}
          </Button>
        </div>

        {/* API Documentation */}
        {showApiDocs && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 glass rounded-xl p-4 border border-[#D4AF37]/10 overflow-hidden"
          >
            <h4 className="text-foreground text-sm font-semibold mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#D4AF37]" />
              Dokumentasi API Bot WhatsApp
            </h4>
            <div className="space-y-2.5 text-xs font-mono">
              {[
                { method: 'GET', endpoint: '/api/bot/pending', desc: 'Ambil semua transaksi pending' },
                { method: 'GET', endpoint: '/api/bot/notifications', desc: 'Poll notifikasi bot' },
                { method: 'GET', endpoint: '/api/bot/send-otp?whatsapp=628xxx', desc: 'Ambil OTP pending' },
                { method: 'GET', endpoint: '/api/bot/config', desc: 'Baca konfigurasi bot' },
                { method: 'PUT', endpoint: '/api/bot/deposit/approve', desc: 'Setujui deposit → saldo otomatis masuk' },
                { method: 'PUT', endpoint: '/api/bot/deposit/reject', desc: 'Tolak deposit' },
                { method: 'PUT', endpoint: '/api/bot/withdraw/approve', desc: 'Setujui withdrawal' },
                { method: 'PUT', endpoint: '/api/bot/withdraw/reject', desc: 'Tolak withdrawal → saldo kembali' },
                { method: 'PUT', endpoint: '/api/bot/config', desc: 'Update konfigurasi bot' },
                { method: 'POST', endpoint: '/api/bot/deposit', desc: 'Buat deposit via bot' },
                { method: 'POST', endpoint: '/api/bot/withdraw', desc: 'Buat withdrawal via bot' },
                { method: 'POST', endpoint: '/api/bot/send-otp', desc: 'Generate & simpan OTP baru' },
                { method: 'DELETE', endpoint: '/api/bot/notifications', desc: 'Hapus notifikasi yang sudah dibaca' },
              ].map((api) => (
                <div key={api.endpoint} className="flex items-start gap-2 text-[11px]">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    api.method === 'GET' ? 'bg-emerald-500/20 text-emerald-400' :
                    api.method === 'POST' ? 'bg-blue-500/20 text-blue-400' :
                    api.method === 'PUT' ? 'bg-amber-500/20 text-amber-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {api.method}
                  </span>
                  <div className="min-w-0">
                    <code className="text-foreground">{api.endpoint}</code>
                    <span className="text-muted-foreground ml-2">{api.desc}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 p-2.5 bg-amber-500/5 rounded-lg border border-amber-500/10">
              <p className="text-amber-400 text-[11px] font-semibold mb-1">Autentikasi</p>
              <p className="text-muted-foreground text-[10px]">
                Semua endpoint bot memerlukan header <code className="text-foreground">X-API-Key: nxv_live_xxx</code>
              </p>
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* API Keys List */}
      {apiKeys.length > 0 ? (
        <div className="space-y-4">
          {apiKeys.map((apiKey, i) => (
            <motion.div
              key={apiKey.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="glass glow-gold rounded-2xl p-4 sm:p-5 hover:glow-gold-strong transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Key Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center shrink-0">
                      <Key className="w-5 h-5 text-[#D4AF37]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-foreground font-semibold text-sm truncate">{apiKey.name}</h3>
                      <p className="text-muted-foreground text-xs font-mono">{apiKey.keyPrefix}</p>
                    </div>
                  </div>

                  {/* Meta Row */}
                  <div className="flex flex-wrap items-center gap-3 mt-3 ml-0 sm:ml-[52px]">
                    <Badge
                      className={`text-[10px] border-0 ${
                        apiKey.isActive
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {apiKey.isActive ? (
                        <ShieldCheck className="w-3 h-3 mr-1" />
                      ) : (
                        <ShieldOff className="w-3 h-3 mr-1" />
                      )}
                      {apiKey.isActive ? 'Aktif' : 'Nonaktif'}
                    </Badge>

                    <div className="flex items-center gap-1 text-muted-foreground text-[11px]">
                      <Clock className="w-3 h-3" />
                      <span>Terakhir: {formatDate(apiKey.lastUsedAt)}</span>
                    </div>

                    <div className="flex items-center gap-1 text-muted-foreground text-[11px]">
                      <Calendar className="w-3 h-3" />
                      <span>Dibuat: {formatDate(apiKey.createdAt)}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-2 glass rounded-xl p-2">
                    <Label className="text-xs text-muted-foreground hidden sm:inline">
                      {apiKey.isActive ? 'Aktif' : 'Nonaktif'}
                    </Label>
                    <Switch
                      checked={apiKey.isActive}
                      onCheckedChange={() => handleToggle(apiKey.id, apiKey.isActive)}
                      disabled={togglingId === apiKey.id}
                    />
                    {togglingId === apiKey.id && (
                      <Loader2 className="w-3 h-3 text-[#D4AF37] animate-spin" />
                    )}
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeleteId(apiKey.id)}
                    className="rounded-xl border-red-500/20 text-red-400 hover:bg-red-500/10 h-9 text-xs px-3"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" />
                    Hapus
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass rounded-2xl p-8 sm:p-12 text-center"
        >
          <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/10 flex items-center justify-center mx-auto mb-4">
            <Key className="w-8 h-8 text-[#D4AF37]/40" />
          </div>
          <h3 className="text-foreground font-semibold mb-2">Belum Ada API Key</h3>
          <p className="text-muted-foreground text-sm mb-4 max-w-sm mx-auto">
            Buat API key baru untuk menghubungkan layanan eksternal seperti WhatsApp bot atau integrasi lainnya.
          </p>
          <Button
            onClick={() => {
              setKeyName('');
              setGeneratedKey(null);
              setGenerateOpen(true);
            }}
            className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
          >
            <Plus className="w-4 h-4 mr-2" />
            Generate Key Pertama
          </Button>
        </motion.div>
      )}

      {/* ───────── Generate Key Dialog ───────── */}
      <Dialog
        open={generateOpen}
        onOpenChange={(open) => {
          if (!open && generatedKey) {
            // Warn before closing if key hasn't been copied
            setGenerateOpen(false);
            setGeneratedKey(null);
          } else {
            setGenerateOpen(open);
          }
        }}
      >
        <DialogContent className="glass-strong border-[#D4AF37]/20 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-gold-gradient">Generate API Key Baru</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {generatedKey
                ? 'Salin API key sekarang — ini satu-satunya kesempatan Anda!'
                : 'Buat kunci API baru untuk integrasi eksternal'}
            </DialogDescription>
          </DialogHeader>

          {!generatedKey ? (
            /* Name Input Phase */
            <div className="space-y-4 py-2">
              <div>
                <Label className="text-muted-foreground text-xs">Nama API Key *</Label>
                <Input
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="Contoh: WhatsApp Bot, CRM Integration"
                  className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleGenerate();
                  }}
                />
              </div>
              <p className="text-muted-foreground text-[11px]">
                Gunakan nama yang deskriptif agar mudah mengidentifikasi penggunaan API key ini.
              </p>
            </div>
          ) : (
            /* Show Generated Key Phase */
            <div className="space-y-4 py-2">
              {/* Warning Banner */}
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-amber-400 text-xs font-semibold">Perhatian!</p>
                  <p className="text-amber-400/80 text-[11px]">
                    Kunci API ini hanya akan ditampilkan sekali. Salin sekarang karena tidak akan bisa dilihat lagi.
                  </p>
                </div>
              </div>

              {/* Key Display */}
              <div>
                <Label className="text-muted-foreground text-xs">
                  API Key — <span className="text-amber-400 font-semibold">{generatedKey.name}</span>
                </Label>
                <div className="mt-1 relative">
                  <div className="glass rounded-xl border-[#D4AF37]/20 p-3 pr-20 font-mono text-xs text-foreground break-all">
                    {keyVisible
                      ? generatedKey.key
                      : generatedKey.key.substring(0, 16) + '•••••••••••••••••••••••••••••••••••••'}
                  </div>
                  <div className="absolute top-2 right-2 flex gap-1">
                    <button
                      onClick={() => setKeyVisible(!keyVisible)}
                      className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
                      title={keyVisible ? 'Sembunyikan' : 'Tampilkan'}
                    >
                      {keyVisible ? (
                        <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                      ) : (
                        <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                    </button>
                    <button
                      onClick={() => handleCopyKey(generatedKey.key)}
                      className="w-7 h-7 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center hover:bg-[#D4AF37]/20 transition-colors"
                      title="Salin"
                    >
                      {keyCopied ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Key Prefix Info */}
              <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
                <Key className="w-3 h-3" />
                <span>Prefix: <code className="text-foreground">{generatedKey.keyPrefix}</code></span>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            {!generatedKey ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => setGenerateOpen(false)}
                  disabled={generating}
                  className="rounded-xl border-[#D4AF37]/20 text-foreground"
                >
                  Batal
                </Button>
                <Button
                  onClick={handleGenerate}
                  disabled={generating || !keyName.trim()}
                  className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90"
                >
                  {generating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Generate'
                  )}
                </Button>
              </>
            ) : (
              <Button
                onClick={() => {
                  setGenerateOpen(false);
                  setGeneratedKey(null);
                }}
                className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90"
              >
                {keyCopied ? 'Selesai' : 'Saya Sudah Menyalin'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ───────── Delete Confirmation ───────── */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="glass-strong border-[#D4AF37]/20">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              Hapus API Key
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Tindakan ini tidak dapat dibatalkan. API key akan dihapus secara permanen dan semua layanan yang menggunakannya akan kehilangan akses.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              className="rounded-xl border-[#D4AF37]/20 text-foreground"
              disabled={deleting}
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-xl bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
