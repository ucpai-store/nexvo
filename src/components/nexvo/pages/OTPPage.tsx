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
import { useT } from '@/lib/i18n';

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
  const { setToken, setUser, token, logout } = useAuthStore();
  const t = useT();

  const phone = (pageData?.phone as string) || (pageData?.whatsapp as string) || '';
  const email = (pageData?.email as string) || '';
  const fromRegister = pageData?.fromRegister as boolean | undefined;
  const fromLogin = pageData?.fromLogin as boolean | undefined;

  // For post-registration/login verification, we only need email verification
  const isPostAuthVerification = fromRegister || fromLogin;

  const [emailOtp, setEmailOtp] = useState('');
  const [emailStatus, setEmailStatus] = useState<VerificationStatus>('pending');
  const [emailCountdown, setEmailCountdown] = useState(60);
  const [emailResending, setEmailResending] = useState(false);

  const emailIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Start countdown for email
  const startCountdown = useCallback(() => {
    setEmailCountdown(60);
    if (emailIntervalRef.current) clearInterval(emailIntervalRef.current);
    emailIntervalRef.current = setInterval(() => {
      setEmailCountdown((prev) => {
        if (prev <= 1) {
          if (emailIntervalRef.current) clearInterval(emailIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  // Initialize countdown timer on mount
  useEffect(() => {
    startCountdown();
    return () => {
      if (emailIntervalRef.current) clearInterval(emailIntervalRef.current);
    };
  }, [startCountdown]);

  // Auto-redirect when email verified
  useEffect(() => {
    if (emailStatus === 'verified') {
      if (fromRegister) {
        toast({ title: 'Terverifikasi!', description: 'Email berhasil diverifikasi. Silakan login.' });
        // Clear token since user needs to login now
        logout();
        const timer = setTimeout(() => navigate('login'), 1500);
        return () => clearTimeout(timer);
      } else if (fromLogin) {
        toast({ title: 'Terverifikasi!', description: 'Email berhasil diverifikasi. Silakan login.' });
        logout();
        const timer = setTimeout(() => navigate('login'), 1500);
        return () => clearTimeout(timer);
      } else {
        toast({ title: 'Berhasil!', description: 'Semua verifikasi selesai. Silakan login.' });
        logout();
        const timer = setTimeout(() => navigate('login'), 1500);
        return () => clearTimeout(timer);
      }
    }
  }, [emailStatus, fromRegister, fromLogin, navigate, logout]);

  const verifyEmailOtp = async (otp: string) => {
    if (otp.length !== 6) {
      toast({ title: 'Error', description: 'Masukkan 6 digit kode OTP', variant: 'destructive' });
      return;
    }

    setEmailStatus('verifying');
    try {
      // Use the send-email-otp verification endpoint
      const res = await fetch('/api/auth/send-email-otp', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });

      // If PUT not supported, fallback to the verify-otp endpoint
      let data;
      if (res.status === 405) {
        // Fallback: use the dedicated email verify endpoint
        const verifyRes = await fetch('/api/auth/verify-email-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, otp }),
        });
        data = await verifyRes.json();
      } else {
        data = await res.json();
      }

      if (data.success) {
        setEmailStatus('verified');
        toast({
          title: 'Terverifikasi!',
          description: 'Email berhasil diverifikasi!',
        });
      } else {
        setEmailStatus('pending');
        setEmailOtp('');
        toast({ title: 'Gagal', description: data.error || 'Kode OTP salah', variant: 'destructive' });
      }
    } catch {
      setEmailStatus('pending');
      setEmailOtp('');
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    }
  };

  const handleResendEmail = async () => {
    setEmailResending(true);
    try {
      const res = await fetch('/api/auth/send-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (data.success) {
        startCountdown();
        toast({
          title: 'Terkirim',
          description: 'Kode OTP baru telah dikirim ke Email Anda',
        });
      } else {
        toast({ title: 'Gagal', description: data.error || 'Gagal mengirim ulang OTP', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    } finally {
      setEmailResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img
          src="/login-register-bg.jpeg"
          alt="Background"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#070B14]/75" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-transparent to-[#070B14]/40" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070B14]/60 via-transparent to-[#070B14]/60" />
        <div className="absolute top-1/4 right-1/4 w-72 h-72 rounded-full bg-[#D4AF37]/5 blur-[120px]" />
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 rounded-full bg-[#1E3A5F]/10 blur-[150px]" />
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
                <div className="absolute inset-0 blur-[25px] bg-[#D4AF37]/15 rounded-full scale-110" />
                <img
                  src="/nexvo-logo.png"
                  alt="NEXVO"
                  className="relative h-20 w-auto object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              </div>
            </motion.div>
            <h2 className="text-foreground text-lg font-bold mb-1">Verifikasi Email</h2>
            <p className="text-muted-foreground text-sm">
              {fromRegister
                ? 'Masukkan kode OTP yang dikirim ke email Anda'
                : fromLogin
                ? 'Email Anda belum diverifikasi. Masukkan kode OTP.'
                : 'Verifikasi email Anda untuk mengaktifkan akun'}
            </p>
          </div>

          {/* Verification Status */}
          <div className={`flex items-center gap-2 p-3 rounded-xl border mb-6 transition-all ${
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
                {emailStatus === 'verified' ? 'Terverifikasi' : `Kode dikirim ke ${maskEmail(email)}`}
              </p>
            </div>
          </div>

          {/* ── Email Verification ── */}
          {emailStatus !== 'verified' && (
            <div className="space-y-5">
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
                    verifyEmailOtp(emailOtp);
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
                      className="h-12 px-4 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all text-sm disabled:opacity-50"
                    >
                      {emailStatus === 'verifying' ? (
                        <div className="w-4 h-4 border-2 border-[#070B14]/30 border-t-[#070B14] rounded-full animate-spin" />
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
                      onClick={handleResendEmail}
                      disabled={emailResending}
                      className="text-[#D4AF37] hover:text-[#F0D060] hover:bg-[#D4AF37]/10 rounded-xl"
                    >
                      <RefreshCw className={`w-4 h-4 mr-2 ${emailResending ? 'animate-spin' : ''}`} />
                      Kirim Ulang Kode
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Verified - success state */}
          {emailStatus === 'verified' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-4"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
              </div>
              <h2 className="text-lg font-bold text-foreground mb-1">Email Terverifikasi!</h2>
              <p className="text-muted-foreground text-sm mb-4">Akun Anda telah aktif. Mengarahkan ke halaman login...</p>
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
