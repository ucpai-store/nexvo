'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Users, Search, Plus, Minus, Ban, CheckCircle2,
  Loader2, ChevronLeft, ChevronRight, Crown, Phone,
  Wallet, AlertTriangle
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { formatRupiah, formatNumber, maskWhatsApp } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

/* ───────── Types ───────── */
interface User {
  id: string;
  userId: string;
  name: string;
  whatsapp: string;
  level: string;
  mainBalance: number;
  profitBalance: number;
  isSuspended: boolean;
  createdAt: string;
}

/* ═══════════════════════════════════════════
   ADMIN USERS PAGE
   ═══════════════════════════════════════════ */
export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [saldoDialog, setSaldoDialog] = useState<{ userId: string; type: 'add' | 'reduce' } | null>(null);
  const [saldoAmount, setSaldoAmount] = useState('');
  const [processing, setProcessing] = useState(false);
  const { adminToken } = useAuthStore();
  const { toast } = useToast();

  const perPage = 10;

  useEffect(() => {
    if (!adminToken) return;
    fetch('/api/admin/users?limit=9999', { headers: { Authorization: `Bearer ${adminToken}` } })
      .then((r) => r.json())
      .then((res) => res.success && setUsers(res.data))
      .catch(() => { toast({ title: 'Error', description: 'Gagal memuat data', variant: 'destructive' }); })
      .finally(() => setLoading(false));
  }, [adminToken, toast]);

  const filtered = useMemo(() => {
    if (!search) return users;
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.userId.toLowerCase().includes(q) ||
        u.whatsapp.includes(q)
    );
  }, [users, search]);

  const totalPages = Math.ceil(filtered.length / perPage);
  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  const handleSaldoAction = async () => {
    if (!saldoDialog || !saldoAmount || !adminToken) return;
    const amount = parseFloat(saldoAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({ title: 'Jumlah tidak valid', variant: 'destructive' });
      return;
    }
    setProcessing(true);
    try {
      const action = saldoDialog.type === 'add' ? 'add-saldo' : 'reduce-saldo';
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id: saldoDialog.userId, action, amount }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: `Saldo berhasil ${saldoDialog.type === 'add' ? 'ditambah' : 'dikurangi'}` });
        setUsers((prev) =>
          prev.map((u) =>
            u.id === saldoDialog.userId
              ? {
                  ...u,
                  mainBalance:
                    saldoDialog.type === 'add'
                      ? u.mainBalance + amount
                      : u.mainBalance - amount,
                }
              : u
          )
        );
        setSaldoDialog(null);
        setSaldoAmount('');
      } else {
        toast({ title: 'Gagal', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setProcessing(false);
    }
  };

  const handleSuspend = async (userId: string, isSuspended: boolean) => {
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id: userId, action: 'suspend' }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: `User ${isSuspended ? 'diaktifkan' : 'disuspend'}` });
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, isSuspended: !isSuspended } : u))
        );
      } else {
        toast({ title: 'Gagal', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gold-gradient">Kelola Users</h1>
          <p className="text-muted-foreground text-sm">{filtered.length} pengguna terdaftar</p>
        </div>

        {/* Search */}
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Cari nama, ID, WhatsApp..."
            className="pl-10 glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </motion.div>

      {/* Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass rounded-2xl overflow-hidden"
      >
        {loading ? (
          <div className="p-6 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-[#D4AF37]/10 hover:bg-transparent">
                    <TableHead className="text-muted-foreground text-xs">ID</TableHead>
                    <TableHead className="text-muted-foreground text-xs">Nama</TableHead>
                    <TableHead className="text-muted-foreground text-xs">WhatsApp</TableHead>
                    <TableHead className="text-muted-foreground text-xs">Level</TableHead>
                    <TableHead className="text-muted-foreground text-xs">Saldo Utama</TableHead>
                    <TableHead className="text-muted-foreground text-xs">Saldo Profit</TableHead>
                    <TableHead className="text-muted-foreground text-xs">Status</TableHead>
                    <TableHead className="text-muted-foreground text-xs text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((user) => (
                    <TableRow key={user.id} className="border-[#D4AF37]/5 hover:bg-white/[0.02]">
                      <TableCell className="text-foreground text-xs font-mono">{user.userId}</TableCell>
                      <TableCell className="text-foreground text-sm font-medium">{user.name}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">{maskWhatsApp(user.whatsapp)}</TableCell>
                      <TableCell>
                        <Badge className={`text-[10px] ${
                          user.level === 'Gold' ? 'bg-[#D4AF37]/10 text-[#D4AF37]' :
                          user.level === 'Platinum' ? 'bg-purple-400/10 text-purple-400' :
                          'bg-gray-400/10 text-gray-400'
                        } border-0`}>
                          <Crown className="w-3 h-3 mr-1" />
                          {user.level}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-foreground text-sm">{formatRupiah(user.mainBalance)}</TableCell>
                      <TableCell className="text-emerald-400 text-sm">{formatRupiah(user.profitBalance)}</TableCell>
                      <TableCell>
                        <Badge className={`text-[10px] ${
                          user.isSuspended
                            ? 'bg-red-500/10 text-red-400'
                            : 'bg-emerald-500/10 text-emerald-400'
                        } border-0`}>
                          {user.isSuspended ? 'Suspended' : 'Aktif'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSaldoDialog({ userId: user.id, type: 'add' })}
                            className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center hover:bg-emerald-500/20 transition-colors"
                            title="Tambah Saldo"
                          >
                            <Plus className="w-3.5 h-3.5 text-emerald-400" />
                          </button>
                          <button
                            onClick={() => setSaldoDialog({ userId: user.id, type: 'reduce' })}
                            className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center hover:bg-orange-500/20 transition-colors"
                            title="Kurangi Saldo"
                          >
                            <Minus className="w-3.5 h-3.5 text-orange-400" />
                          </button>
                          <button
                            onClick={() => handleSuspend(user.id, user.isSuspended)}
                            className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center hover:bg-red-500/20 transition-colors"
                            title={user.isSuspended ? 'Aktifkan' : 'Suspend'}
                          >
                            <Ban className="w-3.5 h-3.5 text-red-400" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards */}
            <div className="lg:hidden space-y-3 p-4">
              {paged.map((user) => (
                <div key={user.id} className="glass rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-foreground font-medium text-sm">{user.name}</p>
                      <p className="text-muted-foreground text-xs font-mono">{user.userId}</p>
                    </div>
                    <Badge className={`text-[10px] ${
                      user.isSuspended ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'
                    } border-0`}>
                      {user.isSuspended ? 'Suspended' : 'Aktif'}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                    <div>
                      <span className="text-muted-foreground">WhatsApp</span>
                      <p className="text-foreground">{maskWhatsApp(user.whatsapp)}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Level</span>
                      <p className="text-[#D4AF37]">{user.level}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Saldo Utama</span>
                      <p className="text-foreground">{formatRupiah(user.mainBalance)}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Saldo Profit</span>
                      <p className="text-emerald-400">{formatRupiah(user.profitBalance)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSaldoDialog({ userId: user.id, type: 'add' })}
                      className="flex-1 rounded-xl border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/10 h-8 text-xs"
                    >
                      <Plus className="w-3 h-3 mr-1" /> Saldo
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSaldoDialog({ userId: user.id, type: 'reduce' })}
                      className="flex-1 rounded-xl border-orange-500/20 text-orange-400 hover:bg-orange-500/10 h-8 text-xs"
                    >
                      <Minus className="w-3 h-3 mr-1" /> Saldo
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSuspend(user.id, user.isSuspended)}
                      className="rounded-xl border-red-500/20 text-red-400 hover:bg-red-500/10 h-8 text-xs px-3"
                    >
                      <Ban className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-[#D4AF37]/10">
                <p className="text-muted-foreground text-xs">
                  Halaman {page} dari {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page === 1}
                    className="w-8 h-8 rounded-lg glass flex items-center justify-center disabled:opacity-30 hover:bg-white/5"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page === totalPages}
                    className="w-8 h-8 rounded-lg glass flex items-center justify-center disabled:opacity-30 hover:bg-white/5"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* Saldo Dialog */}
      <Dialog open={!!saldoDialog} onOpenChange={(open) => { if (!open) setSaldoDialog(null); setSaldoAmount(''); }}>
        <DialogContent className="glass-strong border-[#D4AF37]/20 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-gold-gradient">
              {saldoDialog?.type === 'add' ? 'Tambah Saldo' : 'Kurangi Saldo'}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Masukkan jumlah saldo yang ingin {saldoDialog?.type === 'add' ? 'ditambahkan' : 'dikurangi'}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label className="text-muted-foreground text-xs mb-2 block">Jumlah (Rp)</Label>
            <Input
              type="number"
              value={saldoAmount}
              onChange={(e) => setSaldoAmount(e.target.value)}
              placeholder="Masukkan jumlah..."
              className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground"
            />
            {saldoAmount && parseFloat(saldoAmount) > 0 && (
              <p className="text-foreground text-sm mt-2">
                = {formatRupiah(parseFloat(saldoAmount))}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => { setSaldoDialog(null); setSaldoAmount(''); }}
              disabled={processing}
              className="rounded-xl border-[#D4AF37]/20 text-foreground"
            >
              Batal
            </Button>
            <Button
              onClick={handleSaldoAction}
              disabled={processing || !saldoAmount}
              className={`rounded-xl font-semibold ${
                saldoDialog?.type === 'add'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-orange-600 hover:bg-orange-700 text-white'
              }`}
            >
              {processing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : saldoDialog?.type === 'add' ? (
                'Tambah'
              ) : (
                'Kurangi'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
