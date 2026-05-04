'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Eye, EyeOff, Phone, Lock, ChevronRight, Users, Mail,
  ShieldCheck, TrendingUp, Wallet, Globe
} from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import { useSiteStore } from '@/stores/site-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';

function getPasswordStrength(password: string): { level: number; label: string; color: string } {
  if (!password) return { level: 0, label: '', color: '' };
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { level: 1, label: 'Lemah', color: 'bg-red-500' };
  if (score <= 3) return { level: 2, label: 'Sedang', color: 'bg-yellow-500' };
  return { level: 3, label: 'Kuat', color: 'bg-emerald-500' };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function RegisterPage() {
  const { navigate } = useAppStore();
  const { setToken, setUser } = useAuthStore();
  const { logoUrl } = useSiteStore();
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showReferral, setShowReferral] = useState(false);
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(password);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!whatsapp || !email || !password || !confirmPassword) {
      toast({ title: 'Error', description: 'Semua field harus diisi', variant: 'destructive' });
      return;
    }

    if (!isValidEmail(email)) {
      toast({ title: 'Error', description: 'Format email tidak valid', variant: 'destructive' });
      return;
    }

    if (password.length < 6) {
      toast({ title: 'Error', description: 'Password minimal 6 karakter', variant: 'destructive' });
      return;
    }

    if (password !== confirmPassword) {
      toast({ title: 'Error', description: 'Password tidak cocok', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const body: Record<string, string> = { whatsapp, email, password };
      if (referralCode) body.referralCode = referralCode;

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success) {
        setToken(data.data.token);
        setUser(data.data.user);

        toast({ title: 'Berhasil', description: 'Akun berhasil dibuat! Silakan verifikasi OTP.' });
        navigate('otp', {
          phone: whatsapp,
          email: email,
          whatsapp: whatsapp,
          token: data.data.token,
        });
      } else {
        toast({ title: 'Gagal', description: data.error || 'Registrasi gagal', variant: 'destructive' });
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
      {/* Left side - Branding & Features (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-nexvo-gradient">
          <div className="absolute top-20 right-10 w-72 h-72 rounded-full bg-[#D4AF37]/8 blur-[120px]" />
          <div className="absolute bottom-20 left-10 w-96 h-96 rounded-full bg-[#1E3A5F]/15 blur-[150px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-[#D4AF37]/5" />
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
              <span className="text-gold-gradient">Bergabung Bersama</span>
              <br />
              <span className="text-foreground">NEXVO Sekarang</span>
            </h1>

            <p className="text-foreground/60 text-base xl:text-lg leading-relaxed mb-10 max-w-lg">
              Daftar gratis dan mulai perjalanan investasi digital Anda. Verifikasi cepat melalui WhatsApp & email.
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

      {/* Right side - Register Form */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8 relative">
        {/* Mobile background */}
        <div className="absolute inset-0 lg:hidden">
          <div className="absolute top-20 right-10 w-72 h-72 rounded-full bg-[#D4AF37]/5 blur-[120px]" />
          <div className="absolute bottom-20 left-10 w-96 h-96 rounded-full bg-[#1E3A5F]/10 blur-[150px]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="w-full max-w-md relative z-10"
        >
          <div className="glass-strong rounded-3xl p-6 sm:p-8 glow-gold">
            {/* Logo & Heading */}
            <div className="text-center mb-6">
              {/* Mobile logo */}
              <div className="lg:hidden mb-4">
                <img src={logoUrl} alt="NEXVO" className="h-12 w-auto object-contain mx-auto" onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-new.png'; }} />
              </div>
              <div className="w-14 h-14 rounded-2xl bg-gold-gradient flex items-center justify-center mx-auto mb-4 glow-gold-strong animate-float">
                <Shield className="w-7 h-7 text-[#070B14]" />
              </div>
              <h2 className="text-foreground text-xl font-bold mb-1">Buat Akun Baru</h2>
              <p className="text-muted-foreground text-sm">Daftar untuk mulai berinvestasi di NEXVO</p>
            </div>

            {/* Form */}
            <form onSubmit={handleRegister} className="space-y-4">
              {/* WhatsApp */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm font-medium">Nomor WhatsApp</Label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-muted-foreground text-sm font-medium">
                    <Phone className="w-4 h-4" />
                    <span>+62</span>
                  </div>
                  <Input
                    type="tel"
                    placeholder="8123456789"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value.replace(/[^0-9]/g, ''))}
                    className="pl-20 h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm font-medium">Alamat Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="email"
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20"
                  />
                </div>
                {email && !isValidEmail(email) && (
                  <p className="text-red-400 text-xs">Format email tidak valid</p>
                )}
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm font-medium">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimal 6 karakter"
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
                {/* Strength indicator */}
                {password && (
                  <div className="space-y-1.5">
                    <div className="flex gap-1.5">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`h-1.5 flex-1 rounded-full transition-all ${
                            i <= strength.level ? strength.color : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                    <p className={`text-xs ${
                      strength.level === 1 ? 'text-red-400' : strength.level === 2 ? 'text-yellow-400' : 'text-emerald-400'
                    }`}>
                      Kekuatan: {strength.label}
                    </p>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm font-medium">Konfirmasi Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Ulangi password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-10 pr-10 h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <p className="text-red-400 text-xs">Password tidak cocok</p>
                )}
              </div>

              {/* Referral Code */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-foreground text-sm font-medium">Kode Referral</Label>
                  <button
                    type="button"
                    onClick={() => setShowReferral(!showReferral)}
                    className="text-[#D4AF37] text-xs font-medium hover:underline"
                  >
                    {showReferral ? 'Sembunyikan' : 'Punya kode?'}
                  </button>
                </div>
                {showReferral && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <div className="relative">
                      <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        type="text"
                        placeholder="Masukkan kode referral (opsional)"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                        className="pl-10 h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20"
                      />
                    </div>
                  </motion.div>
                )}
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
                    Daftar Sekarang
                    <ChevronRight className="w-4 h-4" />
                  </div>
                )}
              </Button>
            </form>

            {/* Links */}
            <div className="mt-6 text-center">
              <p className="text-muted-foreground text-sm">
                Sudah punya akun?{' '}
                <button
                  onClick={() => navigate('login')}
                  className="text-[#D4AF37] font-medium hover:underline"
                >
                  Masuk
                </button>
              </p>
            </div>
          </div>

          <p className="text-center text-muted-foreground/40 text-xs mt-6">
            &copy; 2024 NEXVO. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
