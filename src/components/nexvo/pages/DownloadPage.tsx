'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Download, Smartphone, Shield, Zap, TrendingUp,
  CheckCircle2, Star, Globe, Cpu
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useSiteStore } from '@/stores/site-store';

interface ApkData {
  fileName: string;
  filePath: string;
  version: string;
  fileSize: number;
  isActive: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export default function DownloadPage() {
  const { logoUrl } = useSiteStore();
  const [apk, setApk] = useState<ApkData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/apk')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) setApk(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleDownload = () => {
    if (apk?.filePath) {
      window.open(apk.filePath, '_blank');
    } else {
      window.open('/api/apk', '_blank');
    }
  };

  const features = [
    { icon: Shield, title: 'Aman', desc: 'Enkripsi data end-to-end' },
    { icon: Zap, title: 'Cepat', desc: 'Performa tinggi & responsif' },
    { icon: TrendingUp, title: 'Real-time', desc: 'Monitoring profit langsung' },
    { icon: Smartphone, title: 'Mobile First', desc: 'Dioptimalkan untuk mobile' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-foreground text-xl font-bold">Download Aplikasi</h1>
        <p className="text-muted-foreground text-sm">Dapatkan pengalaman terbaik dengan aplikasi NEXVO</p>
      </div>

      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-gold glow-gold-strong rounded-2xl p-6 sm:p-10 text-center relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-[#D4AF37]/5 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-[#1E3A5F]/10 blur-3xl" />

        <div className="relative z-10">
          {/* App Logo */}
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="mx-auto mb-6"
          >
            <div className="relative inline-block">
              <div className="absolute inset-0 blur-[20px] bg-[#D4AF37]/10 rounded-full scale-110" />
              <img
                src="/nexvo-logo.png"
                alt="NEXVO"
                className="relative h-20 sm:h-24 w-auto object-contain"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            </div>
          </motion.div>

          <p className="text-muted-foreground text-sm mb-4">Digital Asset Management</p>

          {apk ? (
            <div className="flex items-center justify-center gap-3 mb-6">
              <Badge className="bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 text-xs">
                v{apk.version}
              </Badge>
              <Badge className="bg-emerald-400/10 text-emerald-400 border border-emerald-400/20 text-xs">
                {formatFileSize(apk.fileSize)}
              </Badge>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 mb-6">
              <Badge className="bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20 text-xs">
                v1.0.0
              </Badge>
            </div>
          )}

          <Button
            onClick={handleDownload}
            className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold-strong h-13 px-8 text-base"
          >
            <Download className="w-5 h-5 mr-2" />
            Download APK
          </Button>

          <p className="text-muted-foreground/60 text-xs mt-3">
            Kompatibel dengan Android 7.0+
          </p>
        </div>
      </motion.div>

      {/* Features */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass rounded-2xl p-5 sm:p-6"
      >
        <h3 className="text-foreground font-semibold text-sm mb-4 flex items-center gap-2">
          <Star className="w-4 h-4 text-[#D4AF37]" />
          Fitur Unggulan
        </h3>
        <div className="grid grid-cols-2 gap-4">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.05 }}
              className="glass rounded-xl p-4 text-center hover:glow-gold transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                <feature.icon className="w-5 h-5 text-[#D4AF37]" />
              </div>
              <p className="text-foreground text-sm font-medium">{feature.title}</p>
              <p className="text-muted-foreground text-xs mt-0.5">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Installation Guide */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass rounded-2xl p-5 sm:p-6"
      >
        <h3 className="text-foreground font-semibold text-sm mb-4 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-[#D4AF37]" />
          Cara Instalasi
        </h3>
        <div className="space-y-3">
          {[
            { step: 1, text: 'Download file APK dari tombol di atas' },
            { step: 2, text: 'Buka file APK yang telah didownload' },
            { step: 3, text: 'Izinkan instalasi dari sumber tidak dikenal' },
            { step: 4, text: 'Tunggu proses instalasi selesai' },
            { step: 5, text: 'Buka aplikasi dan login dengan akun Anda' },
          ].map((item) => (
            <div key={item.step} className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-gold-gradient flex items-center justify-center text-xs font-bold text-[#070B14] shrink-0">
                {item.step}
              </div>
              <p className="text-foreground text-sm">{item.text}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Requirements */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="glass rounded-2xl p-5 sm:p-6"
      >
        <h3 className="text-foreground font-semibold text-sm mb-4 flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#D4AF37]" />
          Persyaratan
        </h3>
        <div className="space-y-2">
          {[
            'Android 7.0 (Nougat) atau lebih baru',
            'Minimal RAM 2GB',
            'Ruang penyimpanan 50MB',
            'Koneksi internet aktif',
          ].map((req) => (
            <div key={req} className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <p className="text-muted-foreground text-sm">{req}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
