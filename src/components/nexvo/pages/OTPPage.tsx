'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Shield, Smartphone, Mail, ChevronRight, RefreshCw, CheckCircle2, ArrowLeft, Send } from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';

function maskPhone(phone: string): string {
  if (!phone) return '62xxx****xxx';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return `+${digits.slice(0, 3)}****`;
  return `+${digits.slice(0, 3)}****${digits.slice(-3)}`;
}

function maskEmail(email: string): string {
  if (!email) return 'e***@email.com';
  const [local, domain] = email.split('@');
  if (!domain) return `${local[0]}***`;
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

type VerificationStatus = 'pending' | 'verifying' | 'verified';

export default function OTPPage() {
  const { navigate, pageData } = useAppStore();
  const { setToken, setUser } = useAuthStore();

  const phone = (pageData?.phone as string) || (pageData?.whatsapp as string) || '';
  const email = (pageData?.email as string) || '';

  const [whatsappOtp, setWhatsappOtp] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [whatsappStatus, setWhatsappStatus] = useState<VerificationStatus>('pending');
  const [emailStatus, setEmailStatus] = useState<VerificationStatus>('pending');
  const [activeTab, setActiveTab] = useState<string>('whatsapp');

  const [whatsappCountdown, setWhatsappCountdown] = useState(60);
  const [emailCountdown, setEmailCountdown] = useState(60);
  const [whatsappResending, setWhatsappResending] = useState(false);
  const [emailResending, setEmailResending] = useState(false);

  const whatsappIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const emailIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Start countdown for a given type
  const startCountdown = useCallback((type: 'whatsapp' | 'email') => {
    const setCountdown = type === 'whatsapp' ? setWhatsappCountdown : setEmailCountdown;
    const intervalRef = type === 'whatsapp' ? whatsappIntervalRef : emailIntervalRef;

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

  // Initialize countdown timers on mount
  useEffect(() => {
    startCountdown('whatsapp');
    startCountdown('email');
    return () => {
      if (whatsappIntervalRef.current) clearInterval(whatsappIntervalRef.current);
      if (emailIntervalRef.current) clearInterval(emailIntervalRef.current);
    };
  }, [startCountdown]);

  // Auto-redirect when both verified
  useEffect(() => {
    if (whatsappStatus === 'verified' && emailStatus === 'verified') {
      toast({ title: 'Berhasil!', description: 'Semua verifikasi selesai. Silakan login.' });
      const timer = setTimeout(() => navigate('login'), 1500);
      return () => clearTimeout(timer);
    }
  }, [whatsappStatus, emailStatus, navigate]);

  const verifyOtp = async (type: 'whatsapp' | 'email', otp: string) => {
    if (otp.length !== 6) {
      toast({ title: 'Error', description: 'Masukkan 6 digit kode OTP', variant: 'destructive' });
      return;
    }

    const setStatus = type === 'whatsapp' ? setWhatsappStatus : setEmailStatus;
    const setOtp = type === 'whatsapp' ? setWhatsappOtp : setEmailOtp;

    setStatus('verifying');
    try {
      const res = await fetch('/api/auth/verify-pre-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          type === 'whatsapp'
            ? { whatsapp: phone, whatsappOtp: otp }
            : { email, emailOtp: otp }
        ),
      });
      const data = await res.json();

      if (data.success) {
        setStatus('verified');
        toast({
          title: 'Terverifikasi!',
          description: type === 'whatsapp' ? 'WhatsApp berhasil diverifikasi' : 'Email berhasil diverifikasi',
        });
      } else {
        setStatus('pending');
        setOtp('');
        toast({ title: 'Gagal', description: data.error || 'Kode OTP salah', variant: 'destructive' });
      }
    } catch {
      setStatus('pending');
      setOtp('');
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    }
  };

  const handleResend = async (type: 'whatsapp' | 'email') => {
    const setResending = type === 'whatsapp' ? setWhatsappResending : setEmailResending;

    setResending(true);
    try {
      const res = await fetch('/api/auth/pre-register-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          type === 'whatsapp' ? { whatsapp: phone } : { email }
        ),
      });
      const data = await res.json();

      if (data.success) {
        startCountdown(type);
        toast({
          title: 'Terkirim',
          description: type === 'whatsapp'
            ? 'Kode OTP baru telah dikirim ke WhatsApp'
            : 'Kode OTP baru telah dikirim ke Email',
        });
      } else {
        toast({ title: 'Gagal', description: data.error || 'Gagal mengirim ulang OTP', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    } finally {
      setResending(false);
    }
  };

  const bothVerified = whatsappStatus === 'verified' && emailStatus === 'verified';

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-nexvo-gradient">
        <div className="absolute top-20 left-10 w-72 h-72 rounded-full bg-[#D4AF37]/5 blur-[120px]" />
        <div className="absolute bottom-20 right-10 w-96 h-96 rounded-full bg-[#1E3A5F]/10 blur-[150px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-[#D4AF37]/5" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass-strong rounded-3xl p-6 sm:p-8 glow-gold">
          {/* Back */}
          <button
            onClick={() => navigate('login')}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Kembali ke Login</span>
          </button>

          {/* Logo & Heading */}
          <div className="text-center mb-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, type: 'spring', stiffness: 200 }}
              className="mb-4"
            >
              <div className="relative inline-block">
                {/* Gold glow behind logo */}
                <div className="absolute inset-0 blur-[25px] bg-[#D4AF37]/15 rounded-full scale-110" />
                <img
                  src="/nexvo-logo.png"
                  alt="NEXVO"
                  className="relative h-20 w-auto object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              </div>
            </motion.div>
            <p className="text-muted-foreground text-sm">
              Verifikasi WhatsApp & Email Anda
            </p>
          </div>

          {/* Verification Status Summary */}
          <div className="flex gap-3 mb-6">
            <div className={`flex-1 flex items-center gap-2 p-3 rounded-xl border transition-all ${
              whatsappStatus === 'verified'
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-white/5 border-white/10'
            }`}>
              <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
                whatsappStatus === 'verified' ? 'text-emerald-400' : 'text-muted-foreground/30'
              }`} />
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground truncate">WhatsApp</p>
                <p className={`text-[10px] ${
                  whatsappStatus === 'verified' ? 'text-emerald-400' : 'text-muted-foreground/50'
                }`}>
                  {whatsappStatus === 'verified' ? 'Terverifikasi' : 'Belum verifikasi'}
                </p>
              </div>
            </div>
            <div className={`flex-1 flex items-center gap-2 p-3 rounded-xl border transition-all ${
              emailStatus === 'verified'
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-white/5 border-white/10'
            }`}>
              <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
                emailStatus === 'verified' ? 'text-emerald-400' : 'text-muted-foreground/30'
              }`} />
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground truncate">Email</p>
                <p className={`text-[10px] ${
                  emailStatus === 'verified' ? 'text-emerald-400' : 'text-muted-foreground/50'
                }`}>
                  {emailStatus === 'verified' ? 'Terverifikasi' : 'Belum verifikasi'}
                </p>
              </div>
            </div>
          </div>

          {/* ── WhatsApp Verification ── */}
          {!bothVerified && (
            <div className="space-y-5">
              {/* WhatsApp */}
              {whatsappStatus !== 'verified' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#25D366]/10 flex items-center justify-center">
                      <Smartphone className="w-4 h-4 text-[#25D366]" />
                    </div>
                    <div>
                      <p className="text-foreground text-sm font-medium">WhatsApp</p>
                      <p className="text-muted-foreground text-xs">{maskPhone(phone)}</p>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      verifyOtp('whatsapp', whatsappOtp);
                    }}
                    className="space-y-3"
                  >
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        placeholder="6 digit kode OTP"
                        value={whatsappOtp}
                        onChange={(e) => setWhatsappOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                        maxLength={6}
                        className="flex-1 h-12 bg-input/50 border-border/50 rounded-xl text-foreground text-center text-lg font-mono tracking-widest placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20"
                      />
                      <Button
                        type="submit"
                        disabled={whatsappStatus === 'verifying' || whatsappOtp.length !== 6}
                        className="h-12 px-4 bg-emerald-500/15 text-emerald-400 font-semibold rounded-xl hover:bg-emerald-500/25 transition-all border border-emerald-500/20 text-sm disabled:opacity-50"
                      >
                        {whatsappStatus === 'verifying' ? (
                          <div className="w-4 h-4 border-2 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                        ) : 'Verifikasi'}
                      </Button>
                    </div>
                  </form>

                  <div className="text-center">
                    {whatsappCountdown > 0 ? (
                      <p className="text-muted-foreground text-sm">
                        Kirim ulang dalam <span className="text-[#D4AF37] font-medium">{whatsappCountdown}s</span>
                      </p>
                    ) : (
                      <Button
                        variant="ghost"
                        onClick={() => handleResend('whatsapp')}
                        disabled={whatsappResending}
                        className="text-[#D4AF37] hover:text-[#F0D060] hover:bg-[#D4AF37]/10 rounded-xl"
                      >
                        <RefreshCw className={`w-4 h-4 mr-2 ${whatsappResending ? 'animate-spin' : ''}`} />
                        Kirim Ulang Kode
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Divider */}
              {whatsappStatus === 'verified' && emailStatus !== 'verified' && (
                <div className="flex items-center gap-2 py-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400 text-xs font-medium">WhatsApp terverifikasi</span>
                </div>
              )}

              {/* Email */}
              {emailStatus !== 'verified' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                      <Mail className="w-4 h-4 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-foreground text-sm font-medium">Email</p>
                      <p className="text-muted-foreground text-xs">{maskEmail(email)}</p>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      verifyOtp('email', emailOtp);
                    }}
                    className="space-y-3"
                  >
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        placeholder="6 digit kode OTP"
                        value={emailOtp}
                        onChange={(e) => setEmailOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                        maxLength={6}
                        className="flex-1 h-12 bg-input/50 border-border/50 rounded-xl text-foreground text-center text-lg font-mono tracking-widest placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20"
                      />
                      <Button
                        type="submit"
                        disabled={emailStatus === 'verifying' || emailOtp.length !== 6}
                        className="h-12 px-4 bg-emerald-500/15 text-emerald-400 font-semibold rounded-xl hover:bg-emerald-500/25 transition-all border border-emerald-500/20 text-sm disabled:opacity-50"
                      >
                        {emailStatus === 'verifying' ? (
                          <div className="w-4 h-4 border-2 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                        ) : 'Verifikasi'}
                      </Button>
                    </div>
                  </form>

                  <div className="text-center">
                    {emailCountdown > 0 ? (
                      <p className="text-muted-foreground text-sm">
                        Kirim ulang dalam <span className="text-[#D4AF37] font-medium">{emailCountdown}s</span>
                      </p>
                    ) : (
                      <Button
                        variant="ghost"
                        onClick={() => handleResend('email')}
                        disabled={emailResending}
                        className="text-[#D4AF37] hover:text-[#F0D060] hover:bg-[#D4AF37]/10 rounded-xl"
                      >
                        <RefreshCw className={`w-4 h-4 mr-2 ${emailResending ? 'animate-spin' : ''}`} />
                        Kirim Ulang Kode
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Both verified - success state */}
          {bothVerified && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-4"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
              </div>
              <h2 className="text-lg font-bold text-foreground mb-1">Semua Terverifikasi!</h2>
              <p className="text-muted-foreground text-sm mb-4">Mengarahkan ke halaman login...</p>
              <Button
                onClick={() => navigate('login')}
                className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm"
              >
                <div className="flex items-center gap-2">
                  Ke Login
                  <ChevronRight className="w-4 h-4" />
                </div>
              </Button>
            </motion.div>
          )}
        </div>

        <p className="text-center text-muted-foreground/40 text-xs mt-6">
          &copy; 2024 NEXVO. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
}
