'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Smartphone, ChevronRight, RefreshCw } from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from '@/components/ui/input-otp';
import { toast } from '@/hooks/use-toast';

export default function OTPPage() {
  const { navigate, pageData } = useAppStore();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [resending, setResending] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const phone = (pageData?.phone as string) || '62xxx****xxx';

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast({ title: 'Error', description: 'Masukkan 6 digit kode OTP', variant: 'destructive' });
      return;
    }

    setLoading(true);
    // Simulate OTP verification (actual API may vary)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      toast({ title: 'Berhasil', description: 'Verifikasi berhasil!' });
      navigate('dashboard');
    } catch {
      toast({ title: 'Gagal', description: 'Kode OTP salah', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    setResending(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setCountdown(60);
      toast({ title: 'Terkirim', description: 'Kode OTP baru telah dikirim' });

      // Restart countdown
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
    } catch {
      toast({ title: 'Gagal', description: 'Gagal mengirim ulang OTP', variant: 'destructive' });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-nexvo-gradient">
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
          {/* Icon */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gold-gradient flex items-center justify-center mx-auto mb-4 glow-gold-strong animate-pulse-gold">
              <Smartphone className="w-8 h-8 text-[#070B14]" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-1">Verifikasi OTP</h1>
            <p className="text-muted-foreground text-sm">
              Kode verifikasi telah dikirim ke
            </p>
            <p className="text-[#D4AF37] font-medium text-sm mt-1">+{phone}</p>
          </div>

          {/* OTP Input */}
          <form onSubmit={handleVerify} className="space-y-6">
            <div className="flex justify-center">
              <InputOTP
                maxLength={6}
                value={otp}
                onChange={setOtp}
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

            {/* Submit */}
            <Button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm disabled:opacity-50"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-[#070B14]/30 border-t-[#070B14] rounded-full animate-spin" />
                  Memverifikasi...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  Verifikasi
                  <ChevronRight className="w-4 h-4" />
                </div>
              )}
            </Button>
          </form>

          {/* Resend */}
          <div className="mt-6 text-center">
            {countdown > 0 ? (
              <p className="text-muted-foreground text-sm">
                Kirim ulang dalam <span className="text-[#D4AF37] font-medium">{countdown}s</span>
              </p>
            ) : (
              <Button
                variant="ghost"
                onClick={handleResend}
                disabled={resending}
                className="text-[#D4AF37] hover:text-[#F0D060] hover:bg-[#D4AF37]/10 rounded-xl"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${resending ? 'animate-spin' : ''}`} />
                Kirim Ulang Kode
              </Button>
            )}
          </div>
        </div>

        <p className="text-center text-muted-foreground/40 text-xs mt-6">
          &copy; 2024 NEXVO. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
}
