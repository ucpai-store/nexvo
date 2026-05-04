'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ShoppingBag, Plus, Pencil, Trash2, Upload, Loader2,
  Image as ImageIcon, X, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { formatRupiah } from '@/lib/auth';
import { getFileUrl } from '@/lib/file-url';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

/* ───────── Types ───────── */
interface Product {
  id: string;
  name: string;
  price: number;
  duration: number;
  estimatedProfit: number;
  quota: number;
  quotaUsed: number;
  description: string;
  profitRate: number;
  banner: string;
  isActive: boolean;
  isStopped: boolean;
}

interface ProductForm {
  name: string;
  price: string;
  duration: string;
  estimatedProfit: string;
  quota: string;
  description: string;
  profitRate: string;
  banner: string;
  isActive: boolean;
}

const emptyForm: ProductForm = {
  name: '',
  price: '',
  duration: '',
  estimatedProfit: '',
  quota: '',
  description: '',
  profitRate: '',
  banner: '',
  isActive: true,
};

/* ═══════════════════════════════════════════
   ADMIN PRODUCTS PAGE
   ═══════════════════════════════════════════ */
export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { adminToken } = useAuthStore();
  const { toast } = useToast();

  useEffect(() => {
    if (!adminToken) return;
    fetch('/api/admin/products', { headers: { Authorization: `Bearer ${adminToken}` } })
      .then((r) => r.json())
      .then((res) => res.success && setProducts(res.data))
      .catch(() => { toast({ title: 'Error', description: 'Gagal memuat data', variant: 'destructive' }); })
      .finally(() => setLoading(false));
  }, [adminToken, toast]);

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setForm((f) => ({ ...f, banner: data.data.url || data.data.filePath }));
        toast({ title: 'Gambar berhasil diupload' });
      } else {
        toast({ title: 'Gagal upload gambar', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!form.name || !form.price || !form.duration || !form.quota) {
      toast({ title: 'Lengkapi semua field wajib', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const body = {
        ...(editId ? { id: editId } : {}),
        name: form.name,
        price: parseFloat(form.price),
        duration: parseInt(form.duration),
        estimatedProfit: parseFloat(form.estimatedProfit) || 0,
        quota: parseInt(form.quota),
        description: form.description,
        profitRate: parseFloat(form.profitRate) || 0,
        banner: form.banner,
        isActive: form.isActive,
      };

      const res = await fetch('/api/admin/products', {
        method: editId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: editId ? 'Produk diperbarui' : 'Produk ditambahkan' });
        setFormOpen(false);
        setEditId(null);
        setForm(emptyForm);
        // Refresh
        const refreshed = await fetch('/api/admin/products', { headers: { Authorization: `Bearer ${adminToken}` } }).then((r) => r.json());
        if (refreshed.success) setProducts(refreshed.data);
      } else {
        toast({ title: 'Gagal menyimpan', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId || !adminToken) return;
    try {
      const res = await fetch('/api/admin/products', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id: deleteId }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: 'Produk dihapus' });
        setProducts((prev) => prev.filter((p) => p.id !== deleteId));
        setDeleteId(null);
      } else {
        toast({ title: 'Gagal menghapus', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Kesalahan Jaringan', variant: 'destructive' });
    }
  };

  const openEdit = (product: Product) => {
    setEditId(product.id);
    setForm({
      name: product.name,
      price: product.price.toString(),
      duration: product.duration.toString(),
      estimatedProfit: product.estimatedProfit.toString(),
      quota: product.quota.toString(),
      description: product.description,
      profitRate: product.profitRate.toString(),
      banner: product.banner,
      isActive: product.isActive,
    });
    setFormOpen(true);
  };

  const openAdd = () => {
    setEditId(null);
    setForm(emptyForm);
    setFormOpen(true);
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
          <h1 className="text-2xl sm:text-3xl font-bold text-gold-gradient">Kelola Produk</h1>
          <p className="text-muted-foreground text-sm">{products.length} produk terdaftar</p>
        </div>
        <Button
          onClick={openAdd}
          className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
        >
          <Plus className="w-4 h-4 mr-2" />
          Tambah Produk
        </Button>
      </motion.div>

      {/* Products Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product, i) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass glow-gold rounded-2xl overflow-hidden group hover:glow-gold-strong transition-all"
            >
              {/* Product Banner */}
              <div className="relative h-32 overflow-hidden">
                {product.banner ? (
                  <img src={getFileUrl(product.banner)} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-card-gradient flex items-center justify-center">
                    <ImageIcon className="w-8 h-8 text-[#D4AF37]/20" />
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <Badge className={`text-[10px] border-0 ${
                    product.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {product.isActive ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                </div>
                {product.isStopped && (
                  <div className="absolute top-2 left-2">
                    <Badge className="bg-orange-500/20 text-orange-400 border-0 text-[10px]">Dihentikan</Badge>
                  </div>
                )}
              </div>

              {/* Product Info */}
              <div className="p-4">
                <h3 className="text-foreground font-semibold text-sm mb-1 line-clamp-1">{product.name}</h3>
                <p className="text-gold-gradient font-bold text-lg mb-2">{formatRupiah(product.price)}</p>
                <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                  <div className="text-center">
                    <p className="text-foreground font-medium">{product.duration}h</p>
                    <p className="text-muted-foreground">Durasi</p>
                  </div>
                  <div className="text-center">
                    <p className="text-emerald-400 font-medium">{product.profitRate}%</p>
                    <p className="text-muted-foreground">Profit</p>
                  </div>
                  <div className="text-center">
                    <p className="text-foreground font-medium">{product.quotaUsed}/{product.quota}</p>
                    <p className="text-muted-foreground">Kuota</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(product)}
                    className="flex-1 rounded-xl border-[#D4AF37]/20 text-foreground hover:bg-white/5 h-8 text-xs"
                  >
                    <Pencil className="w-3 h-3 mr-1" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeleteId(product.id)}
                    className="rounded-xl border-red-500/20 text-red-400 hover:bg-red-500/10 h-8 text-xs px-3"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass rounded-2xl p-8 text-center">
          <ShoppingBag className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-foreground font-semibold mb-2">Belum Ada Produk</h3>
          <p className="text-muted-foreground text-sm mb-4">Klik tombol di atas untuk menambah produk baru</p>
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="glass-strong border-[#D4AF37]/20 max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-gold-gradient">
              {editId ? 'Edit Produk' : 'Tambah Produk Baru'}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {editId ? 'Perbarui informasi produk' : 'Isi detail produk baru'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Name */}
            <div>
              <Label className="text-muted-foreground text-xs">Nama Produk *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Contoh: Paket Emas Premium"
                className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1"
              />
            </div>

            {/* Price & Duration */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-muted-foreground text-xs">Harga (Rp) *</Label>
                <Input
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  placeholder="100000"
                  className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1"
                />
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Durasi (Hari) *</Label>
                <Input
                  type="number"
                  value={form.duration}
                  onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                  placeholder="30"
                  className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1"
                />
              </div>
            </div>

            {/* Est. Profit & Profit Rate */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-muted-foreground text-xs">Est. Profit (Rp)</Label>
                <Input
                  type="number"
                  value={form.estimatedProfit}
                  onChange={(e) => setForm((f) => ({ ...f, estimatedProfit: e.target.value }))}
                  placeholder="15000"
                  className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1"
                />
              </div>
              <div>
                <Label className="text-muted-foreground text-xs">Profit Rate (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={form.profitRate}
                  onChange={(e) => setForm((f) => ({ ...f, profitRate: e.target.value }))}
                  placeholder="5.0"
                  className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1"
                />
              </div>
            </div>

            {/* Quota */}
            <div>
              <Label className="text-muted-foreground text-xs">Kuota *</Label>
              <Input
                type="number"
                value={form.quota}
                onChange={(e) => setForm((f) => ({ ...f, quota: e.target.value }))}
                placeholder="100"
                className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1"
              />
            </div>

            {/* Description */}
            <div>
              <Label className="text-muted-foreground text-xs">Deskripsi</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Deskripsi produk..."
                rows={3}
                className="glass rounded-xl border-[#D4AF37]/20 bg-transparent text-foreground mt-1 resize-none"
              />
            </div>

            {/* Banner Upload */}
            <div>
              <Label className="text-muted-foreground text-xs">Banner Produk</Label>
              <div className="mt-1">
                {form.banner ? (
                  <div className="relative rounded-xl overflow-hidden h-32">
                    <img src={getFileUrl(form.banner)} alt="Banner preview" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setForm((f) => ({ ...f, banner: '' }))}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500/80 flex items-center justify-center"
                    >
                      <X className="w-3 h-3 text-white" />
                    </button>
                  </div>
                ) : (
                  <label className="block glass rounded-xl border-2 border-dashed border-[#D4AF37]/20 p-6 text-center cursor-pointer hover:border-[#D4AF37]/40 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file);
                      }}
                    />
                    {uploading ? (
                      <Loader2 className="w-6 h-6 text-[#D4AF37] mx-auto animate-spin" />
                    ) : (
                      <>
                        <Upload className="w-6 h-6 text-[#D4AF37] mx-auto mb-2" />
                        <p className="text-muted-foreground text-xs">Klik untuk upload gambar</p>
                      </>
                    )}
                  </label>
                )}
              </div>
            </div>

            {/* Active Toggle */}
            <div className="flex items-center justify-between glass rounded-xl p-3">
              <Label className="text-foreground text-sm">Produk Aktif</Label>
              <Switch
                checked={form.isActive}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={saving}
              className="rounded-xl border-[#D4AF37]/20 text-foreground"
            >
              Batal
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editId ? 'Simpan' : 'Tambah'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="glass-strong border-[#D4AF37]/20">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              Hapus Produk
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Tindakan ini tidak dapat dibatalkan. Produk akan dihapus secara permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl border-[#D4AF37]/20 text-foreground">
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="rounded-xl bg-red-600 hover:bg-red-700 text-white"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
