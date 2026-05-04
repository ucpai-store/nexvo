'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Eye, EyeOff, Phone, Mail, Lock, ChevronRight,
  Wallet, TrendingUp, ShieldCheck, Zap, BarChart3, Globe
} from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import { useSiteStore } from '@/stores/site-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';

function isEmail(input: string): boolean {
  return input.includes('@');
}

export default function LoginPage() {
  const { navigate } = useAppStore();
  const { setToken, setUser } = useAuthStore();
  const { logoUrl } = useSiteStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const inputIsEmail = isEmail(identifier);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      toast({ title: 'Error', description: 'Semua field harus diisi', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const payload: Record<string, string> = { password };
      if (inputIsEmail) {
        payload.email = identifier.trim();
      } else {
        payload.whatsapp = identifier.replace(/[^0-9]/g, '');
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        // Check if user is verified
        if (data.data.user && !data.data.user.isVerified) {
          toast({
            title: 'Belum Terverifikasi',
            description: 'Akun Anda belum diverifikasi. Silakan verifikasi OTP Anda.',
            variant: 'destructive',
          });
          navigate('otp', {
            phone: data.data.user.whatsapp || '',
            email: data.data.user.email || '',
            whatsapp: data.data.user.whatsapp || '',
            token: data.data.token,
          });
          return;
        }

        setToken(data.data.token);
        setUser(data.data.user);

        // Fetch full profile
        try {
          const profileRes = await fetch('/api/user/profile', {
            headers: { Authorization: `Bearer ${data.data.token}` },
          });
          const profileData = await profileRes.json();
          if (profileData.success) {
            setUser(profileData.data);
          }
        } catch {
          // Profile fetch failed, continue with login data
        }

        toast({ title: 'Berhasil', description: 'Selamat datang kembali!' });
        navigate('dashboard');
      } else {
        toast({ title: 'Gagal', description: data.error || 'Login gagal', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: ShieldCheck, title: 'Aman & Terpercaya', desc: 'Enkripsi SSL 256-bit' },
    { icon: TrendingUp, title: 'Profit Harian', desc: 'Hasil terukur & transparan' },
    { icon: Wallet, title: 'Transaksi Cepat', desc: 'Deposit & withdraw instan' },
    { icon: Globe, title: 'Akses 24/7', desc: 'Dari mana saja, kapan saja' },
  ];

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col lg:flex-row">
      {/* Left side - Branding & Features (hidden on mobile, visible on lg+) */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-nexvo-gradient">
          <div className="absolute top-20 left-10 w-72 h-72 rounded-full bg-[#D4AF37]/8 blur-[120px]" />
          <div className="absolute bottom-20 right-10 w-96 h-96 rounded-full bg-[#1E3A5F]/15 blur-[150px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-[#D4AF37]/5" />
          <div className="absolute top-1/3 right-1/4 w-[300px] h-[300px] rounded-full border border-[#D4AF37]/3" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            {/* Logo */}
            <div className="flex items-center gap-3 mb-8">
              <img src={logoUrl} alt="NEXVO" className="h-14 w-auto object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-new.png'; }} />
            </div>

            {/* Heading */}
            <h1 className="text-4xl xl:text-5xl font-bold mb-4 leading-tight">
              <span className="text-gold-gradient">Platform Investasi</span>
              <br />
              <span className="text-foreground">Digital Terpercaya</span>
            </h1>

            <p className="text-foreground/60 text-base xl:text-lg leading-relaxed mb-10 max-w-lg">
              Mulai perjalanan investasi digital Anda bersama NEXVO. Kelola aset, pantau profit, dan nikmati transaksi yang aman dan transparan.
            </p>

            {/* Features Grid */}
            <div className="grid grid-cols-2 gap-4">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="glass rounded-2xl p-4 group hover:glow-gold transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <feature.icon className="w-5 h-5 text-[#D4AF37]" />
                  </div>
                  <h3 className="text-foreground font-semibold text-sm mb-1">{feature.title}</h3>
                  <p className="text-muted-foreground text-xs">{feature.desc}</p>
                </motion.div>
              ))}
            </div>

            {/* Stats */}
            <div className="flex items-center gap-8 mt-10 pt-8 border-t border-[#D4AF37]/10">
              <div>
                <div className="text-2xl font-bold text-gold-gradient">99.9%</div>
                <div className="text-muted-foreground text-xs">Uptime</div>
              </div>
              <div className="w-px h-10 bg-[#D4AF37]/10" />
              <div>
                <div className="text-2xl font-bold text-gold-gradient">24/7</div>
                <div className="text-muted-foreground text-xs">Support</div>
              </div>
              <div className="w-px h-10 bg-[#D4AF37]/10" />
              <div>
                <div className="text-2xl font-bold text-gold-gradient">256-bit</div>
                <div className="text-muted-foreground text-xs">Enkripsi</div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right side - Login Form */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8 relative">
        {/* Mobile background decorations */}
        <div className="absolute inset-0 lg:hidden">
          <div className="absolute top-20 left-10 w-72 h-72 rounded-full bg-[#D4AF37]/5 blur-[120px]" />
          <div className="absolute bottom-20 right-10 w-96 h-96 rounded-full bg-[#1E3A5F]/10 blur-[150px]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="w-full max-w-md relative z-10"
        >
          <div className="glass-strong rounded-3xl p-6 sm:p-8 glow-gold">
            {/* Logo & Heading */}
            <div className="text-center mb-8">
              {/* Mobile logo */}
              <div className="lg:hidden mb-4">
                <img src={logoUrl} alt="NEXVO" className="h-12 w-auto object-contain mx-auto" onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-new.png'; }} />
              </div>
              <div className="w-14 h-14 rounded-2xl bg-gold-gradient flex items-center justify-center mx-auto mb-4 glow-gold-strong animate-float">
                <Shield className="w-7 h-7 text-[#070B14]" />
              </div>
              <h2 className="text-foreground text-xl font-bold mb-1">Masuk ke Akun</h2>
              <p className="text-muted-foreground text-sm">Masuk untuk mengakses platform NEXVO</p>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-5">
              {/* WhatsApp / Email */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm font-medium">
                  WhatsApp / Email
                </Label>
                <div className="relative">
                  {inputIsEmail ? (
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  ) : (
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-muted-foreground text-sm font-medium">
                      <Phone className="w-4 h-4" />
                      {!identifier && <span>+62</span>}
                    </div>
                  )}
                  <Input
                    type="text"
                    placeholder="Nomor WhatsApp atau Email"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className={`${inputIsEmail ? 'pl-10' : identifier ? 'pl-10' : 'pl-20'} h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20`}
                  />
                </div>
                <p className="text-muted-foreground/60 text-xs">
                  Masukkan nomor WhatsApp atau alamat email Anda
                </p>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm font-medium">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-[#070B14]/30 border-t-[#070B14] rounded-full animate-spin" />
                    Memproses...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    Masuk
                    <ChevronRight className="w-4 h-4" />
                  </div>
                )}
              </Button>
            </form>

            {/* Links */}
            <div className="mt-6 text-center space-y-3">
              <p className="text-muted-foreground text-sm">
                Belum punya akun?{' '}
                <button
                  onClick={() => navigate('register')}
                  className="text-[#D4AF37] font-medium hover:underline"
                >
                  Daftar Sekarang
                </button>
              </p>
              <button
                onClick={() => navigate('admin-login')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[#D4AF37]/50 hover:text-[#D4AF37] hover:bg-[#D4AF37]/5 transition-all text-xs font-medium"
              >
                <Shield className="w-3.5 h-3.5" />
                Admin Panel
              </button>
            </div>
          </div>

          {/* Decorative bottom text */}
          <p className="text-center text-muted-foreground/40 text-xs mt-6">
            &copy; 2024 NEXVO. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
