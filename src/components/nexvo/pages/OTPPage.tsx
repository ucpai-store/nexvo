'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Shield, Smartphone, Mail, ChevronRight, RefreshCw, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from '@/components/ui/input-otp';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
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
  const token = (pageData?.token as string) || '';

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
      setToken(token);
      toast({ title: 'Berhasil!', description: 'Semua verifikasi selesai. Mengarahkan ke dashboard...' });
      const timer = setTimeout(() => navigate('dashboard'), 1200);
      return () => clearTimeout(timer);
    }
  }, [whatsappStatus, emailStatus, token, setToken, navigate]);

  const verifyOtp = async (type: 'whatsapp' | 'email', otp: string) => {
    if (otp.length !== 6) {
      toast({ title: 'Error', description: 'Masukkan 6 digit kode OTP', variant: 'destructive' });
      return;
    }

    const setStatus = type === 'whatsapp' ? setWhatsappStatus : setEmailStatus;
    const setOtp = type === 'whatsapp' ? setWhatsappOtp : setEmailOtp;

    setStatus('verifying');
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          type,
          otp,
          ...(type === 'whatsapp' ? { whatsapp: phone } : { email }),
        }),
      });
      const data = await res.json();

      if (data.success) {
        setStatus('verified');
        if (data.data?.user) setUser(data.data.user);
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
    const endpoint = type === 'whatsapp' ? '/api/auth/resend-otp' : '/api/auth/send-email-otp';

    setResending(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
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

          {/* Icon */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gold-gradient flex items-center justify-center mx-auto mb-4 glow-gold-strong animate-pulse-gold">
              <Shield className="w-8 h-8 text-[#070B14]" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-1">Verifikasi OTP</h1>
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

          {/* Tabs for WhatsApp / Email */}
          {!bothVerified && (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="w-full bg-white/5 border border-white/10 rounded-xl p-1 h-auto">
                <TabsTrigger
                  value="whatsapp"
                  disabled={whatsappStatus === 'verified'}
                  className="flex-1 py-2.5 rounded-lg data-[state=active]:bg-[#D4AF37]/15 data-[state=active]:text-[#D4AF37] text-muted-foreground text-xs font-medium gap-1.5 disabled:opacity-50"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  WhatsApp
                  {whatsappStatus === 'verified' && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                </TabsTrigger>
                <TabsTrigger
                  value="email"
                  disabled={emailStatus === 'verified'}
                  className="flex-1 py-2.5 rounded-lg data-[state=active]:bg-[#D4AF37]/15 data-[state=active]:text-[#D4AF37] text-muted-foreground text-xs font-medium gap-1.5 disabled:opacity-50"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email
                  {emailStatus === 'verified' && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                </TabsTrigger>
              </TabsList>

              {/* WhatsApp Tab */}
              <TabsContent value="whatsapp" className="mt-5">
                {whatsappStatus === 'verified' ? (
                  <div className="text-center py-6">
                    <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                    <p className="text-emerald-400 font-medium text-sm">WhatsApp Terverifikasi</p>
                  </div>
                ) : (
                  <>
                    <p className="text-center text-muted-foreground text-sm mb-1">
                      Kode verifikasi dikirim ke
                    </p>
                    <p className="text-center text-[#D4AF37] font-medium text-sm mb-5">
                      {maskPhone(phone)}
                    </p>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        verifyOtp('whatsapp', whatsappOtp);
                      }}
                      className="space-y-5"
                    >
                      <div className="flex justify-center">
                        <InputOTP
                          maxLength={6}
                          value={whatsappOtp}
                          onChange={setWhatsappOtp}
                          containerClassName="gap-2"
                        >
                          <InputOTPGroup>
                            <InputOTPSlot
                              index={0}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                            <InputOTPSlot
                              index={1}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                            <InputOTPSlot
                              index={2}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                          </InputOTPGroup>
                          <InputOTPSeparator className="text-muted-foreground/30" />
                          <InputOTPGroup>
                            <InputOTPSlot
                              index={3}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                            <InputOTPSlot
                              index={4}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                            <InputOTPSlot
                              index={5}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                          </InputOTPGroup>
                        </InputOTP>
                      </div>

                      <Button
                        type="submit"
                        disabled={whatsappStatus === 'verifying' || whatsappOtp.length !== 6}
                        className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm disabled:opacity-50"
                      >
                        {whatsappStatus === 'verifying' ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-[#070B14]/30 border-t-[#070B14] rounded-full animate-spin" />
                            Memverifikasi...
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            Verifikasi WhatsApp
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        )}
                      </Button>
                    </form>

                    {/* Resend */}
                    <div className="mt-5 text-center">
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
                  </>
                )}
              </TabsContent>

              {/* Email Tab */}
              <TabsContent value="email" className="mt-5">
                {emailStatus === 'verified' ? (
                  <div className="text-center py-6">
                    <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                    <p className="text-emerald-400 font-medium text-sm">Email Terverifikasi</p>
                  </div>
                ) : (
                  <>
                    <p className="text-center text-muted-foreground text-sm mb-1">
                      Kode verifikasi dikirim ke
                    </p>
                    <p className="text-center text-[#D4AF37] font-medium text-sm mb-5">
                      {maskEmail(email)}
                    </p>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        verifyOtp('email', emailOtp);
                      }}
                      className="space-y-5"
                    >
                      <div className="flex justify-center">
                        <InputOTP
                          maxLength={6}
                          value={emailOtp}
                          onChange={setEmailOtp}
                          containerClassName="gap-2"
                        >
                          <InputOTPGroup>
                            <InputOTPSlot
                              index={0}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                            <InputOTPSlot
                              index={1}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                            <InputOTPSlot
                              index={2}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                          </InputOTPGroup>
                          <InputOTPSeparator className="text-muted-foreground/30" />
                          <InputOTPGroup>
                            <InputOTPSlot
                              index={3}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                            <InputOTPSlot
                              index={4}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                            <InputOTPSlot
                              index={5}
                              className="w-12 h-14 text-lg font-bold bg-input/50 border-border/50 rounded-xl text-foreground data-[active=true]:border-[#D4AF37]/50 data-[active=true]:ring-[#D4AF37]/20"
                            />
                          </InputOTPGroup>
                        </InputOTP>
                      </div>

                      <Button
                        type="submit"
                        disabled={emailStatus === 'verifying' || emailOtp.length !== 6}
                        className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm disabled:opacity-50"
                      >
                        {emailStatus === 'verifying' ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-[#070B14]/30 border-t-[#070B14] rounded-full animate-spin" />
                            Memverifikasi...
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            Verifikasi Email
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        )}
                      </Button>
                    </form>

                    {/* Resend */}
                    <div className="mt-5 text-center">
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
                  </>
                )}
              </TabsContent>
            </Tabs>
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
              <p className="text-muted-foreground text-sm mb-4">Mengarahkan ke dashboard...</p>
              <Button
                onClick={() => navigate('dashboard')}
                className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm"
              >
                <div className="flex items-center gap-2">
                  Ke Dashboard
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
