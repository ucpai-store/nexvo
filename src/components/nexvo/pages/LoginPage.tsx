'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Eye, EyeOff, Phone, Mail, Lock, ChevronRight,
} from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import { useSiteStore } from '@/stores/site-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { useT } from '@/lib/i18n';
import LanguageSwitcher from '@/components/nexvo/shared/LanguageSwitcher';

function isEmail(input: string): boolean {
  return input.includes('@');
}

export default function LoginPage() {
  const { navigate } = useAppStore();
  const { setToken, setUser } = useAuthStore();
  const { logoUrl } = useSiteStore();
  const t = useT();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const inputIsEmail = isEmail(identifier);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      toast({ title: 'Error', description: t('common.allFieldsRequired'), variant: 'destructive' });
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

        toast({ title: 'Success', description: t('auth.loginSuccess') });
        navigate('home');
      } else {
        // Check if email not verified - auto-redirect to OTP page
        if (data.code === 'EMAIL_NOT_VERIFIED') {
          toast({ title: 'Email Not Verified', description: 'A verification code has been sent to your email. Please verify to activate your account.' });
          // Navigate to OTP page with the user's email
          navigate('otp', { email: data.email || '', fromLogin: true });
          return;
        }
        toast({ title: 'Failed', description: data.error || 'Login failed', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Network error. Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Language Switcher - Top Right */}
      <div className="absolute top-4 right-4 z-20">
        <LanguageSwitcher />
      </div>

      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src="/login-register-bg.jpeg"
          alt="Background"
          className="w-full h-full object-cover"
        />
        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-[#070B14]/75" />
        {/* Gradient overlay from bottom */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-transparent to-[#070B14]/40" />
        {/* Side gradient */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#070B14]/60 via-transparent to-[#070B14]/60" />
        {/* Subtle gold glow accents */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full bg-[#D4AF37]/5 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-[#1E3A5F]/10 blur-[150px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10 px-4 sm:px-0"
      >
        <div className="glass-strong rounded-3xl p-6 sm:p-8 glow-gold">
          {/* Logo & Heading */}
          <div className="text-center mb-8">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, type: 'spring', stiffness: 200 }}
              className="mb-5"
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
            <p className="text-muted-foreground text-sm">Sign in to access your NEXVO account</p>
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
                  placeholder={t('auth.enterWhatsappOrEmail')}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className={`${inputIsEmail ? 'pl-10' : identifier ? 'pl-10' : 'pl-20'} h-12 bg-input/50 border-border/50 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20`}
                />
              </div>
              <p className="text-muted-foreground/60 text-xs">
                Enter your WhatsApp number or email address
              </p>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label className="text-foreground text-sm font-medium">{t('auth.password')}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t('auth.enterPassword')}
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
                  {t('common.processing')}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  {t('auth.login')}
                  <ChevronRight className="w-4 h-4" />
                </div>
              )}
            </Button>
          </form>

          {/* Links */}
          <div className="mt-6 text-center space-y-3">
            <button
              onClick={() => navigate('forgot-password')}
              className="text-[#D4AF37]/70 hover:text-[#D4AF37] text-sm font-medium hover:underline transition-colors"
            >
              Forgot Password?
            </button>
            <p className="text-muted-foreground text-sm">
              {t('auth.noAccount')}{' '}
              <button
                onClick={() => navigate('register')}
                className="text-[#D4AF37] font-medium hover:underline"
              >
                {t('auth.registerNow')}
              </button>
            </p>
            <button
              onClick={() => navigate('admin-login')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[#D4AF37]/50 hover:text-[#D4AF37] hover:bg-[#D4AF37]/5 transition-all text-xs font-medium"
            >
              <Shield className="w-3.5 h-3.5" />
              {t('auth.adminPanel')}
            </button>
          </div>
        </div>

        {/* Decorative bottom text */}
        <p className="text-center text-muted-foreground/40 text-xs mt-6">
          &copy; 2024 NEXVO. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
}
