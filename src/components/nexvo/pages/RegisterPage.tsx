'use client';

import { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Eye, EyeOff, Phone, Lock, ChevronRight, Users, Mail,
  ShieldCheck, TrendingUp, Wallet, Globe, CheckCircle2, RefreshCw,
  MessageCircle, Send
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

  // Form fields
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showReferral, setShowReferral] = useState(false);
  const [loading, setLoading] = useState(false);

  // OTP state
  const [whatsappOtp, setWhatsappOtp] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [whatsappOtpSent, setWhatsappOtpSent] = useState(false);
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [whatsappVerified, setWhatsappVerified] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [sendingWaOtp, setSendingWaOtp] = useState(false);
  const [sendingEmOtp, setSendingEmOtp] = useState(false);
  const [verifyingWaOtp, setVerifyingWaOtp] = useState(false);
  const [verifyingEmOtp, setVerifyingEmOtp] = useState(false);

  // Countdown timers
  const [waCountdown, setWaCountdown] = useState(0);
  const [emCountdown, setEmCountdown] = useState(0);
  const waIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const emIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startCountdown = useCallback((type: 'wa' | 'em') => {
    const setCountdown = type === 'wa' ? setWaCountdown : setEmCountdown;
    const intervalRef = type === 'wa' ? waIntervalRef : emIntervalRef;

    setCountdown(60);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const strength = getPasswordStrength(password);
  const cleanWhatsapp = whatsapp.replace(/[^0-9]/g, '');
  const canRegister = whatsappVerified && emailVerified && password.length >= 6 && password === confirmPassword;

  // ── Send WhatsApp OTP ──
  const handleSendWaOtp = async () => {
    if (cleanWhatsapp.length < 10) {
      toast({ title: 'Error', description: 'Masukkan nomor WhatsApp yang valid', variant: 'destructive' });
      return;
    }
    setSendingWaOtp(true);
    try {
      const res = await fetch('/api/auth/pre-register-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsapp: cleanWhatsapp }),
      });
      const data = await res.json();
      if (data.success) {
        setWhatsappOtpSent(true);
        startCountdown('wa');
        toast({ title: 'Terkirim!', description: 'Kode OTP telah dikirim ke WhatsApp Anda' });
      } else {
        toast({ title: 'Gagal', description: data.error || 'Gagal mengirim OTP', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    } finally {
      setSendingWaOtp(false);
    }
  };

  // ── Send Email OTP ──
  const handleSendEmOtp = async () => {
    if (!isValidEmail(email)) {
      toast({ title: 'Error', description: 'Masukkan email yang valid', variant: 'destructive' });
      return;
    }
    setSendingEmOtp(true);
    try {
      const res = await fetch('/api/auth/pre-register-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailOtpSent(true);
        startCountdown('em');
        toast({ title: 'Terkirim!', description: 'Kode OTP telah dikirim ke email Anda' });
      } else {
        toast({ title: 'Gagal', description: data.error || 'Gagal mengirim OTP', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    } finally {
      setSendingEmOtp(false);
    }
  };

  // ── Verify WhatsApp OTP ──
  const handleVerifyWaOtp = async () => {
    if (whatsappOtp.length !== 6) {
      toast({ title: 'Error', description: 'Masukkan 6 digit kode OTP', variant: 'destructive' });
      return;
    }
    setVerifyingWaOtp(true);
    try {
      const res = await fetch('/api/auth/verify-pre-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsapp: cleanWhatsapp, whatsappOtp }),
      });
      const data = await res.json();
      if (data.success && data.data.whatsappVerified) {
        setWhatsappVerified(true);
        toast({ title: 'Terverifikasi!', description: 'Nomor WhatsApp berhasil diverifikasi' });
      } else {
        setWhatsappOtp('');
        toast({ title: 'Gagal', description: data.error || 'Kode OTP salah', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    } finally {
      setVerifyingWaOtp(false);
    }
  };

  // ── Verify Email OTP ──
  const handleVerifyEmOtp = async () => {
    if (emailOtp.length !== 6) {
      toast({ title: 'Error', description: 'Masukkan 6 digit kode OTP', variant: 'destructive' });
      return;
    }
    setVerifyingEmOtp(true);
    try {
      const res = await fetch('/api/auth/verify-pre-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, emailOtp }),
      });
      const data = await res.json();
      if (data.success && data.data.emailVerified) {
        setEmailVerified(true);
        toast({ title: 'Terverifikasi!', description: 'Email berhasil diverifikasi' });
      } else {
        setEmailOtp('');
        toast({ title: 'Gagal', description: data.error || 'Kode OTP salah', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    } finally {
      setVerifyingEmOtp(false);
    }
  };

  // ── Final Registration ──
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!whatsapp || !email || !password || !confirmPassword) {
      toast({ title: 'Error', description: 'Semua field harus diisi', variant: 'destructive' });
      return;
    }

    if (!whatsappVerified || !emailVerified) {
      toast({ title: 'Error', description: 'Verifikasi OTP WhatsApp dan email terlebih dahulu', variant: 'destructive' });
      return;
    }

    if (password !== confirmPassword) {
      toast({ title: 'Error', description: 'Password tidak cocok', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const body: Record<string, string> = { whatsapp: cleanWhatsapp, email, password };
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

        toast({ title: 'Berhasil!', description: 'Akun berhasil dibuat! Selamat datang di NEXVO.' });
        navigate('dashboard');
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
      {/* Left side - Branding (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] relative overflow-hidden">
        <div className="absolute inset-0 bg-nexvo-gradient">
          <div className="absolute top-20 right-10 w-72 h-72 rounded-full bg-[#D4AF37]/8 blur-[120px]" />
          <div className="absolute bottom-20 left-10 w-96 h-96 rounded-full bg-[#1E3A5F]/15 blur-[150px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-[#D4AF37]/5" />
        </div>

        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="flex items-center gap-3 mb-8">
              <img src={logoUrl} alt="NEXVO" className="h-14 w-auto object-contain" onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-new.png'; }} />
            </div>

            <h1 className="text-4xl xl:text-5xl font-bold mb-4 leading-tight">
              <span className="text-gold-gradient">Bergabung Bersama</span>
              <br />
              <span className="text-foreground">NEXVO Sekarang</span>
            </h1>

            <p className="text-foreground/60 text-base xl:text-lg leading-relaxed mb-10 max-w-lg">
              Daftar gratis dan mulai perjalanan investasi digital Anda. Verifikasi cepat melalui WhatsApp & email.
            </p>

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
              <div className="lg:hidden mb-4">
                <img src={logoUrl} alt="NEXVO" className="h-12 w-auto object-contain mx-auto" onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-new.png'; }} />
              </div>
              <div className="w-14 h-14 rounded-2xl bg-gold-gradient flex items-center justify-center mx-auto mb-4 glow-gold-strong animate-float">
                <Shield className="w-7 h-7 text-[#070B14]" />
              </div>
              <h2 className="text-foreground text-xl font-bold mb-1">Buat Akun Baru</h2>
              <p className="text-muted-foreground text-sm">Daftar dan verifikasi WhatsApp & email Anda</p>
            </div>

            {/* Verification Status Summary */}
            <div className="flex gap-3 mb-6">
              <div className={`flex-1 flex items-center gap-2 p-3 rounded-xl border transition-all ${
                whatsappVerified
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-white/5 border-white/10'
              }`}>
                <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
                  whatsappVerified ? 'text-emerald-400' : 'text-muted-foreground/30'
                }`} />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">WhatsApp</p>
                  <p className={`text-[10px] ${whatsappVerified ? 'text-emerald-400' : 'text-muted-foreground/50'}`}>
                    {whatsappVerified ? '✓ Terverifikasi' : 'Belum verifikasi'}
                  </p>
                </div>
              </div>
              <div className={`flex-1 flex items-center gap-2 p-3 rounded-xl border transition-all ${
                emailVerified
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-white/5 border-white/10'
              }`}>
                <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
                  emailVerified ? 'text-emerald-400' : 'text-muted-foreground/30'
                }`} />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">Email</p>
                  <p className={`text-[10px] ${emailVerified ? 'text-emerald-400' : 'text-muted-foreground/50'}`}>
                    {emailVerified ? '✓ Terverifikasi' : 'Belum verifikasi'}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
              {/* ── WhatsApp Number + OTP ── */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm font-medium">Nomor WhatsApp</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-muted-foreground text-sm font-medium">
                      <MessageCircle className="w-4 h-4" />
                      <span>+62</span>
                    </div>
                    <Input
                      type="tel"
                      placeholder="8123456789"
                      value={whatsapp}
                      onChange={(e) => { setWhatsapp(e.target.value.replace(/[^0-9]/g, '')); setWhatsappVerified(false); setWhatsappOtpSent(false); }}
                      disabled={whatsappVerified}
                      className="pl-[72px] h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20 disabled:opacity-60"
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={handleSendWaOtp}
                    disabled={sendingWaOtp || waCountdown > 0 || cleanWhatsapp.length < 10 || whatsappVerified}
                    className="h-12 px-4 bg-[#D4AF37]/15 text-[#D4AF37] font-semibold rounded-xl hover:bg-[#D4AF37]/25 transition-all border border-[#D4AF37]/20 whitespace-nowrap text-sm disabled:opacity-50"
                  >
                    {sendingWaOtp ? (
                      <div className="w-4 h-4 border-2 border-[#D4AF37]/30 border-t-[#D4AF37] rounded-full animate-spin" />
                    ) : waCountdown > 0 ? (
                      `${waCountdown}s`
                    ) : whatsappVerified ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 mr-1" />
                        Kirim
                      </>
                    )}
                  </Button>
                </div>

                {/* WhatsApp OTP Input - shown after OTP sent */}
                {whatsappOtpSent && !whatsappVerified && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="flex gap-2 mt-2"
                  >
                    <Input
                      type="text"
                      placeholder="Masukkan 6 digit kode OTP"
                      value={whatsappOtp}
                      onChange={(e) => setWhatsappOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                      maxLength={6}
                      className="flex-1 h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20 text-center text-lg font-mono tracking-widest"
                    />
                    <Button
                      type="button"
                      onClick={handleVerifyWaOtp}
                      disabled={verifyingWaOtp || whatsappOtp.length !== 6}
                      className="h-12 px-4 bg-emerald-500/15 text-emerald-400 font-semibold rounded-xl hover:bg-emerald-500/25 transition-all border border-emerald-500/20 whitespace-nowrap text-sm disabled:opacity-50"
                    >
                      {verifyingWaOtp ? (
                        <div className="w-4 h-4 border-2 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                      ) : (
                        'Verifikasi'
                      )}
                    </Button>
                  </motion.div>
                )}

                {/* WhatsApp Verified indicator */}
                {whatsappVerified && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 mt-1"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400 text-xs font-medium">WhatsApp terverifikasi</span>
                  </motion.div>
                )}

                {/* Resend WhatsApp OTP */}
                {whatsappOtpSent && !whatsappVerified && waCountdown === 0 && (
                  <button
                    type="button"
                    onClick={handleSendWaOtp}
                    disabled={sendingWaOtp}
                    className="flex items-center gap-1.5 text-[#D4AF37] text-xs font-medium hover:underline mt-1"
                  >
                    <RefreshCw className={`w-3 h-3 ${sendingWaOtp ? 'animate-spin' : ''}`} />
                    Kirim ulang kode OTP
                  </button>
                )}
              </div>

              {/* ── Email + OTP ── */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm font-medium">Alamat Email</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="nama@email.com"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setEmailVerified(false); setEmailOtpSent(false); }}
                      disabled={emailVerified}
                      className="pl-10 h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20 disabled:opacity-60"
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={handleSendEmOtp}
                    disabled={sendingEmOtp || emCountdown > 0 || !isValidEmail(email) || emailVerified}
                    className="h-12 px-4 bg-[#D4AF37]/15 text-[#D4AF37] font-semibold rounded-xl hover:bg-[#D4AF37]/25 transition-all border border-[#D4AF37]/20 whitespace-nowrap text-sm disabled:opacity-50"
                  >
                    {sendingEmOtp ? (
                      <div className="w-4 h-4 border-2 border-[#D4AF37]/30 border-t-[#D4AF37] rounded-full animate-spin" />
                    ) : emCountdown > 0 ? (
                      `${emCountdown}s`
                    ) : emailVerified ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 mr-1" />
                        Kirim
                      </>
                    )}
                  </Button>
                </div>

                {/* Email OTP Input - shown after OTP sent */}
                {emailOtpSent && !emailVerified && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="flex gap-2 mt-2"
                  >
                    <Input
                      type="text"
                      placeholder="Masukkan 6 digit kode OTP"
                      value={emailOtp}
                      onChange={(e) => setEmailOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                      maxLength={6}
                      className="flex-1 h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20 text-center text-lg font-mono tracking-widest"
                    />
                    <Button
                      type="button"
                      onClick={handleVerifyEmOtp}
                      disabled={verifyingEmOtp || emailOtp.length !== 6}
                      className="h-12 px-4 bg-emerald-500/15 text-emerald-400 font-semibold rounded-xl hover:bg-emerald-500/25 transition-all border border-emerald-500/20 whitespace-nowrap text-sm disabled:opacity-50"
                    >
                      {verifyingEmOtp ? (
                        <div className="w-4 h-4 border-2 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                      ) : (
                        'Verifikasi'
                      )}
                    </Button>
                  </motion.div>
                )}

                {/* Email Verified indicator */}
                {emailVerified && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 mt-1"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400 text-xs font-medium">Email terverifikasi</span>
                  </motion.div>
                )}

                {/* Resend Email OTP */}
                {emailOtpSent && !emailVerified && emCountdown === 0 && (
                  <button
                    type="button"
                    onClick={handleSendEmOtp}
                    disabled={sendingEmOtp}
                    className="flex items-center gap-1.5 text-[#D4AF37] text-xs font-medium hover:underline mt-1"
                  >
                    <RefreshCw className={`w-3 h-3 ${sendingEmOtp ? 'animate-spin' : ''}`} />
                    Kirim ulang kode OTP
                  </button>
                )}
              </div>

              {/* ── Divider ── */}
              <div className="relative flex items-center gap-3 py-1">
                <div className="flex-1 h-px bg-border/30" />
                <span className="text-muted-foreground/50 text-xs">Data Akun</span>
                <div className="flex-1 h-px bg-border/30" />
              </div>

              {/* ── Password ── */}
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

              {/* ── Confirm Password ── */}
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

              {/* ── Referral Code ── */}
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

              {/* ── Submit ── */}
              <Button
                type="submit"
                disabled={loading || !canRegister}
                className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm disabled:opacity-50"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-[#070B14]/30 border-t-[#070B14] rounded-full animate-spin" />
                    Mendaftar...
                  </div>
                ) : !whatsappVerified || !emailVerified ? (
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Verifikasi OTP Terlebih Dahulu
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
