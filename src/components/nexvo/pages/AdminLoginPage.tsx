'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Eye, EyeOff, User, Lock, ChevronRight, ArrowLeft, AlertTriangle, LockKeyhole } from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';

export default function AdminLoginPage() {
  const { navigate } = useAppStore();
  const { setAdminToken, setAdmin } = useAuthStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lockMessage, setLockMessage] = useState('');
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      toast({ title: 'Error', description: 'Username/Email dan password wajib diisi', variant: 'destructive' });
      return;
    }

    setLoading(true);
    setLockMessage('');
    setRemainingAttempts(null);

    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (data.success) {
        setAdminToken(data.data.token);
        setAdmin(data.data.admin);
        toast({ title: '✅ Berhasil', description: `Selamat datang, ${data.data.admin.name}!` });
        navigate('admin-dashboard');
      } else {
        // Check if account is locked
        if (res.status === 423) {
          setLockMessage(data.error);
        }
        // Parse remaining attempts from error message
        const match = data.error?.match(/Sisa percobaan:\s*(\d+)/);
        if (match) {
          setRemainingAttempts(parseInt(match[1]));
        }
        toast({ title: 'Login Gagal', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan jaringan', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-[#070B14]">
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-[#1E3A5F]/8 blur-[150px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-[#D4AF37]/5 blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full border border-[#D4AF37]/5" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full border border-[#D4AF37]/3" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] rounded-full border border-[#D4AF37]/10" />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass-strong rounded-3xl p-6 sm:p-8 glow-gold-strong relative overflow-hidden">
          {/* Decorative corner accents */}
          <div className="absolute top-0 left-0 w-20 h-20 border-t-2 border-l-2 border-[#D4AF37]/20 rounded-tl-3xl" />
          <div className="absolute bottom-0 right-0 w-20 h-20 border-b-2 border-r-2 border-[#D4AF37]/20 rounded-br-3xl" />

          {/* Back button */}
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-2 text-muted-foreground hover:text-[#D4AF37] transition-colors mb-6 relative z-10"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Kembali ke Beranda</span>
          </button>

          {/* Logo Section */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="text-center mb-8 relative z-10"
          >
            <div className="relative inline-block">
              <div className="w-20 h-20 rounded-2xl bg-gold-gradient flex items-center justify-center mx-auto glow-gold-strong animate-float">
                <Shield className="w-10 h-10 text-[#070B14]" />
              </div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5, type: 'spring' }}
                className="absolute -top-2 -right-4"
              >
                <Badge className="bg-[#D4AF37] text-[#070B14] text-[10px] font-bold px-2.5 py-0.5 border-0 shadow-lg">
                  ADMIN
                </Badge>
              </motion.div>
            </div>
            <h1 className="text-3xl font-bold text-gold-gradient mt-4 mb-1">NEXVO</h1>
            <p className="text-muted-foreground text-sm">Admin Control Panel</p>
            <div className="flex items-center justify-center gap-2 mt-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-xs font-medium">Secure Connection</span>
            </div>
          </motion.div>

          {/* Lock Warning */}
          {lockMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3"
            >
              <LockKeyhole className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-red-400 text-sm font-medium">Akun Terkunci</p>
                <p className="text-red-400/70 text-xs mt-0.5">{lockMessage}</p>
              </div>
            </motion.div>
          )}

          {/* Remaining Attempts Warning */}
          {remainingAttempts !== null && remainingAttempts <= 3 && remainingAttempts > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-5 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-start gap-3"
            >
              <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-yellow-400 text-sm font-medium">Perhatian</p>
                <p className="text-yellow-400/70 text-xs mt-0.5">Sisa percobaan login: {remainingAttempts}x</p>
              </div>
            </motion.div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5 relative z-10">
            {/* Username/Email Field */}
            <div className="space-y-2">
              <Label className="text-foreground text-sm font-medium">Username / Email</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Masukkan username atau email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-10 h-12 bg-[#0F172A]/60 border-[#D4AF37]/20 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20 transition-colors"
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <Label className="text-foreground text-sm font-medium">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-12 bg-[#0F172A]/60 border-[#D4AF37]/20 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:border-[#D4AF37]/50 focus:ring-[#D4AF37]/20 transition-colors"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-[#D4AF37] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Security Notice */}
            <div className="flex items-center gap-2 p-3 rounded-xl bg-[#D4AF37]/5 border border-[#D4AF37]/10">
              <Shield className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                Area khusus admin. Semua aktivitas dicatat dan dipantau.
              </p>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading || !!lockMessage}
              className="w-full h-12 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all glow-gold text-sm disabled:opacity-50"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-[#070B14]/30 border-t-[#070B14] rounded-full animate-spin" />
                  Memverifikasi...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <LockKeyhole className="w-4 h-4" />
                  Login Admin
                  <ChevronRight className="w-4 h-4" />
                </div>
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#D4AF37]/10" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[#0F172A] px-3 text-muted-foreground">atau</span>
            </div>
          </div>

          {/* Link to user login */}
          <div className="text-center">
            <button
              onClick={() => navigate('login')}
              className="text-muted-foreground text-sm hover:text-[#D4AF37] transition-colors inline-flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5" />
              Login sebagai User
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6 space-y-1">
          <p className="text-muted-foreground/40 text-xs">
            &copy; {new Date().getFullYear()} NEXVO Admin Panel
          </p>
          <p className="text-muted-foreground/30 text-[10px]">
            Unauthorized access is strictly prohibited and monitored
          </p>
        </div>
      </motion.div>
    </div>
  );
}
