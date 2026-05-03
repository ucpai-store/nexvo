'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownCircle, Upload, Image as ImageIcon, CheckCircle2,
  Clock, XCircle, QrCode, Camera, Loader2, AlertTriangle, RefreshCw
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { formatRupiah } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';

interface Deposit {
  id: string;
  amount: number;
  proofImage: string;
  status: string;
  note: string;
  createdAt: string;
}

interface SystemSettings {
  [key: string]: string;
}

const presetAmounts = [
  { label: '50K', value: 50000 },
  { label: '100K', value: 100000 },
  { label: '250K', value: 250000 },
  { label: '500K', value: 500000 },
  { label: '1M', value: 1000000 },
];

function getStatusBadge(status: string) {
  switch (status) {
    case 'success':
    case 'approved':
      return <Badge className="bg-emerald-400/10 text-emerald-400 border border-emerald-400/20 text-[10px]"><CheckCircle2 className="w-3 h-3 mr-0.5" />Berhasil</Badge>;
    case 'pending':
      return <Badge className="bg-yellow-400/10 text-yellow-400 border border-yellow-400/20 text-[10px]"><Clock className="w-3 h-3 mr-0.5" />Pending</Badge>;
    case 'failed':
    case 'rejected':
      return <Badge className="bg-red-400/10 text-red-400 border border-red-400/20 text-[10px]"><XCircle className="w-3 h-3 mr-0.5" />Gagal</Badge>;
    default:
      return <Badge className="bg-white/5 text-muted-foreground text-[10px]">{status}</Badge>;
  }
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function DepositPage() {
  const { token } = useAuthStore();
  const [amount, setAmount] = useState('');
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string>('');
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [settings, setSettings] = useState<SystemSettings>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const [depositRes, settingsRes] = await Promise.all([
        fetch('/api/deposit', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/system'),
      ]);
      const depositData = await depositRes.json();
      const settingsData = await settingsRes.json();

      if (depositData.success) setDeposits(depositData.data || []);
      if (settingsData.success) setSettings(settingsData.data || {});
    } catch {
      setError('Gagal memuat data deposit. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: 'Error', description: 'Ukuran file maksimal 5MB', variant: 'destructive' });
        return;
      }
      setProofImage(file);
      const reader = new FileReader();
      reader.onload = () => setProofPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseInt(amount.replace(/[^0-9]/g, ''));
    if (!numAmount || numAmount < 10000) {
      toast({ title: 'Error', description: 'Minimal deposit Rp10.000', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      let filePath = '';

      // Upload proof image first if provided
      if (proofImage) {
        const formData = new FormData();
        formData.append('file', proofImage);
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const uploadData = await uploadRes.json();
        if (uploadData.success) {
          filePath = uploadData.data.url || uploadData.data.filePath || '';
        } else {
          toast({ title: 'Gagal Upload', description: 'Gagal mengupload bukti transfer', variant: 'destructive' });
          setSubmitting(false);
          return;
        }
      }

      // Submit deposit
      const res = await fetch('/api/deposit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: numAmount, proofImage: filePath }),
      });
      const data = await res.json();

      if (data.success) {
        toast({ title: 'Berhasil', description: 'Deposit berhasil diajukan' });
        setAmount('');
        setProofImage(null);
        setProofPreview('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        fetchData();
      } else {
        toast({ title: 'Gagal', description: data.error || 'Deposit gagal', variant: 'destructive' });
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
        <h1 className="text-foreground text-xl font-bold">Deposit</h1>
        <p className="text-muted-foreground text-sm">Top up saldo akun Anda</p>
      </div>

      {/* Deposit Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass glow-gold rounded-2xl p-5 sm:p-6"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Amount */}
          <div className="space-y-2">
            <Label className="text-foreground text-sm font-medium">Jumlah Deposit</Label>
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
          </div>

          {/* Preset amounts */}
          <div className="flex flex-wrap gap-2">
            {presetAmounts.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setAmount(preset.value.toString())}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  amount === preset.value.toString()
                    ? 'bg-gold-gradient text-[#070B14] glow-gold'
                    : 'glass text-muted-foreground hover:text-foreground hover:glow-gold'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* QRIS */}
          {settings.qris_image && (
            <div className="space-y-2">
              <Label className="text-foreground text-sm font-medium">Scan QRIS untuk Pembayaran</Label>
              <div className="glass rounded-xl p-4 flex justify-center">
                <div className="w-48 h-48 rounded-xl bg-white p-2">
                  <img
                    src={settings.qris_image}
                    alt="QRIS Payment"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Upload Proof */}
          <div className="space-y-2">
            <Label className="text-foreground text-sm font-medium">Bukti Transfer (Opsional)</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            {proofPreview ? (
              <div className="relative glass rounded-xl p-3">
                <img
                  src={proofPreview}
                  alt="Preview"
                  className="w-full max-h-48 object-contain rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => {
                    setProofImage(null);
                    setProofPreview('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="absolute top-5 right-5 p-1.5 rounded-lg bg-red-500/80 text-white hover:bg-red-500 transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full glass rounded-xl p-8 flex flex-col items-center gap-3 hover:glow-gold transition-all group cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Camera className="w-6 h-6 text-[#D4AF37]" />
                </div>
                <div className="text-center">
                  <p className="text-foreground text-sm font-medium">Upload Bukti Transfer</p>
                  <p className="text-muted-foreground text-xs">PNG, JPG maks. 5MB</p>
                </div>
              </button>
            )}
          </div>

          {/* Submit */}
          <Button
            type="submit"
            disabled={submitting || !amount}
            className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm disabled:opacity-50"
          >
            {submitting ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <ArrowDownCircle className="w-4 h-4" />
                Deposit {amount ? formatRupiah(parseInt(amount)) : ''}
              </div>
            )}
          </Button>
        </form>
      </motion.div>

      {/* Deposit History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass rounded-2xl p-5 sm:p-6"
      >
        <h3 className="text-foreground font-semibold text-sm sm:text-base mb-4">Riwayat Deposit</h3>

        {deposits.length > 0 ? (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {deposits.map((deposit) => (
              <div key={deposit.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors">
                <div className="w-9 h-9 rounded-xl bg-emerald-400/10 flex items-center justify-center shrink-0">
                  <ArrowDownCircle className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-foreground text-sm font-medium">Deposit</p>
                  <p className="text-muted-foreground text-xs">{formatDate(deposit.createdAt)}</p>
                  {deposit.note && (
                    <p className="text-muted-foreground text-xs mt-0.5 italic">{deposit.note}</p>
                  )}
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <p className="text-emerald-400 text-sm font-semibold">
                    +{formatRupiah(deposit.amount)}
                  </p>
                  {getStatusBadge(deposit.status)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Clock className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-muted-foreground text-sm">Belum ada riwayat deposit</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
