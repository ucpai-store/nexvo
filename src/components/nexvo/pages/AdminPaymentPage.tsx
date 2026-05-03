'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Upload, Save, Loader2, QrCode,
  Settings, CheckCircle2
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

/* ═══════════════════════════════════════════
   ADMIN PAYMENT PAGE
   ═══════════════════════════════════════════ */
export default function AdminPaymentPage() {
  const [qrisImage, setQrisImage] = useState('');
  const [autoPayment, setAutoPayment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { adminToken } = useAuthStore();
  const { toast } = useToast();

  useEffect(() => {
    if (!adminToken) return;
    fetch('/api/admin/settings', { headers: { Authorization: `Bearer ${adminToken}` } })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          const settings = res.data as Record<string, string>;
          setQrisImage(settings.qris_image || '');
          setAutoPayment(settings.auto_payment === 'true');
        }
      })
      .catch(() => { toast({ title: 'Error', description: 'Gagal memuat pengaturan', variant: 'destructive' }); })
      .finally(() => setLoading(false));
  }, [adminToken, toast]);

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        const url = data.data.url || data.data.filePath;
        setQrisImage(url);
        toast({ title: 'Gambar QRIS berhasil diupload' });
      } else {
        toast({ title: 'Gagal upload gambar', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const settings = [
        { key: 'qris_image', value: qrisImage },
        { key: 'auto_payment', value: autoPayment.toString() },
      ];
      const results = await Promise.all(
        settings.map((setting) =>
          fetch('/api/admin/settings', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminToken}`,
            },
            body: JSON.stringify(setting),
          }).then((r) => r.json())
        )
      );
      const failed = results.filter((r) => !r.success);
      if (failed.length > 0) {
        toast({ title: 'Gagal menyimpan pengaturan', description: `${failed.length} pengaturan gagal disimpan`, variant: 'destructive' });
      } else {
        toast({ title: 'Pengaturan pembayaran disimpan' });
      }
    } catch {
      toast({ title: 'Gagal menyimpan pengaturan', description: 'Kesalahan jaringan', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <Skeleton className="h-10 w-64 mb-6" />
        <div className="space-y-6">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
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
        className="mb-6"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-gold-gradient">Pengaturan Pembayaran</h1>
        <p className="text-muted-foreground text-sm">Kelola metode dan pengaturan pembayaran</p>
      </motion.div>

      <div className="max-w-2xl space-y-6">
        {/* QRIS Image */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass glow-gold rounded-2xl p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <QrCode className="w-5 h-5 text-[#D4AF37]" />
            <h3 className="text-foreground font-semibold">Gambar QRIS</h3>
          </div>

          {qrisImage ? (
            <div className="relative mb-4">
              <div className="rounded-xl overflow-hidden bg-white/5 p-4 flex items-center justify-center max-w-xs mx-auto">
                <img src={qrisImage} alt="QRIS" className="max-w-full max-h-64 object-contain" />
              </div>
              <div className="flex items-center gap-2 mt-4">
                <label className="flex-1 cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                    }}
                  />
                  <div className="glass rounded-xl p-3 text-center hover:bg-white/5 transition-colors">
                    {uploading ? (
                      <Loader2 className="w-5 h-5 text-[#D4AF37] mx-auto animate-spin" />
                    ) : (
                      <Upload className="w-5 h-5 text-[#D4AF37] mx-auto mb-1" />
                    )}
                    <p className="text-muted-foreground text-xs">Ganti Gambar</p>
                  </div>
                </label>
                <Button
                  variant="outline"
                  onClick={() => setQrisImage('')}
                  className="rounded-xl border-red-500/20 text-red-400 hover:bg-red-500/10 h-auto py-3"
                >
                  Hapus
                </Button>
              </div>
            </div>
          ) : (
            <label className="block cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUpload(file);
                }}
              />
              <div className="glass rounded-2xl border-2 border-dashed border-[#D4AF37]/20 p-8 text-center hover:border-[#D4AF37]/40 transition-colors">
                {uploading ? (
                  <Loader2 className="w-10 h-10 text-[#D4AF37] mx-auto animate-spin" />
                ) : (
                  <>
                    <Upload className="w-10 h-10 text-[#D4AF37] mx-auto mb-3" />
                    <p className="text-foreground font-medium text-sm mb-1">Upload Gambar QRIS</p>
                    <p className="text-muted-foreground text-xs">Klik untuk memilih file gambar</p>
                  </>
                )}
              </div>
            </label>
          )}
        </motion.div>

        {/* Auto Payment Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass glow-gold rounded-2xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Settings className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="text-foreground font-semibold">Auto Payment</h3>
              </div>
              <p className="text-muted-foreground text-sm">
                Otomatis menyetujui deposit yang masuk
              </p>
            </div>
            <Switch
              checked={autoPayment}
              onCheckedChange={setAutoPayment}
            />
          </div>
          {autoPayment && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-emerald-400 text-sm font-medium">Auto Payment Aktif</p>
                  <p className="text-emerald-400/70 text-xs">
                    Deposit akan otomatis disetujui tanpa review manual
                  </p>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* Save Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-gold-gradient text-[#070B14] font-semibold rounded-2xl hover:opacity-90 transition-all h-12 glow-gold-strong"
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
            ) : (
              <Save className="w-5 h-5 mr-2" />
            )}
            Simpan Pengaturan
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
