'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, Image as ImageIcon, Save, RotateCcw, Check, AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useSiteStore } from '@/stores/site-store';
import { Button } from '@/components/ui/button';

export default function AdminAppearancePage() {
  const { adminToken } = useAuthStore();
  const { logoUrl, fetchSettings, setLogoUrl } = useSiteStore();
  const [currentLogo, setCurrentLogo] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch current logo on mount
  useEffect(() => {
    fetchCurrentLogo();
  }, []);

  const fetchCurrentLogo = async () => {
    try {
      const res = await fetch('/api/admin/logo', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setCurrentLogo(data.data.url);
          setLogoUrl(data.data.url);
        }
      }
    } catch {
      // Use default
      setCurrentLogo('/nexvo-logo-new.png');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      setMessage({ type: 'error', text: 'Tipe file tidak diizinkan. Gunakan JPG, PNG, GIF, WebP, atau SVG.' });
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'File terlalu besar. Maksimum 5MB.' });
      return;
    }

    setSelectedFile(file);
    setMessage(null);

    // Create preview
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPreviewUrl(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append('logo', selectedFile);

      const res = await fetch('/api/admin/logo', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: formData,
      });

      const data = await res.json();

      if (data.success) {
        const newUrl = data.data.url + '?t=' + Date.now(); // cache bust
        setCurrentLogo(newUrl);
        setLogoUrl(newUrl);
        setPreviewUrl(null);
        setSelectedFile(null);
        setMessage({ type: 'success', text: 'Logo website berhasil diperbarui!' });

        // Refresh site settings globally
        fetchSettings();

        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        setMessage({ type: 'error', text: data.error || 'Gagal mengunggah logo' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Terjadi kesalahan saat mengunggah logo' });
    } finally {
      setUploading(false);
    }
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setSelectedFile(null);
    setMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      setMessage({ type: 'error', text: 'Tipe file tidak diizinkan. Gunakan JPG, PNG, GIF, WebP, atau SVG.' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'File terlalu besar. Maksimum 5MB.' });
      return;
    }

    setSelectedFile(file);
    setMessage(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      setPreviewUrl(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-gold-gradient">Tampilan Website</h1>
        <p className="text-muted-foreground mt-1 text-sm">Kelola logo dan tampilan website NEXVO</p>
      </motion.div>

      {/* Message */}
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mb-6 flex items-center gap-2 p-4 rounded-xl text-sm ${
            message.type === 'success'
              ? 'bg-green-500/10 border border-green-500/20 text-green-400'
              : 'bg-red-500/10 border border-red-500/20 text-red-400'
          }`}
        >
          {message.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          {message.text}
        </motion.div>
      )}

      {/* Logo Management */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass rounded-2xl p-6 sm:p-8"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center">
            <ImageIcon className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div>
            <h2 className="text-foreground font-semibold text-lg">Logo Website</h2>
            <p className="text-muted-foreground text-xs">Logo ini akan ditampilkan di seluruh halaman website</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Current Logo */}
          <div>
            <h3 className="text-foreground text-sm font-medium mb-3">Logo Saat Ini</h3>
            <div className="glass-strong rounded-xl p-6 flex items-center justify-center min-h-[200px]">
              <img
                src={currentLogo}
                alt="Current Logo"
                className="max-h-32 max-w-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/nexvo-logo-new.png';
                }}
              />
            </div>
            <p className="text-muted-foreground text-xs mt-2 text-center">
              Logo aktif yang ditampilkan di website
            </p>
          </div>

          {/* Upload New Logo */}
          <div>
            <h3 className="text-foreground text-sm font-medium mb-3">Upload Logo Baru</h3>

            {/* Drop Zone */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
              className="glass-strong rounded-xl p-6 min-h-[200px] flex flex-col items-center justify-center cursor-pointer border-2 border-dashed border-border hover:border-[#D4AF37]/30 transition-colors group"
            >
              {previewUrl ? (
                <div className="text-center">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="max-h-28 max-w-full object-contain mx-auto mb-3"
                  />
                  <p className="text-muted-foreground text-xs">
                    {selectedFile?.name} ({selectedFile ? (selectedFile.size / 1024).toFixed(1) : 0} KB)
                  </p>
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/10 flex items-center justify-center mx-auto mb-3 group-hover:bg-[#D4AF37]/20 transition-colors">
                    <Upload className="w-6 h-6 text-[#D4AF37]" />
                  </div>
                  <p className="text-foreground text-sm font-medium mb-1">
                    Klik atau seret file ke sini
                  </p>
                  <p className="text-muted-foreground text-xs">
                    JPG, PNG, GIF, WebP, SVG • Maks 5MB
                  </p>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Action Buttons */}
            {selectedFile && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 mt-4"
              >
                <Button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="flex-1 bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 glow-gold"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Mengunggah...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Simpan Logo
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleReset}
                  variant="ghost"
                  className="rounded-xl text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Batal
                </Button>
              </motion.div>
            )}
          </div>
        </div>

        {/* Tips */}
        <div className="mt-8 p-4 rounded-xl bg-[#D4AF37]/5 border border-[#D4AF37]/10">
          <h4 className="text-[#D4AF37] text-sm font-medium mb-2">💡 Tips Logo</h4>
          <ul className="text-muted-foreground text-xs space-y-1.5">
            <li>• Gunakan logo dengan latar transparan (PNG/SVG) untuk hasil terbaik</li>
            <li>• Ukuran rekomendasi: lebar 200-400px untuk tampilan optimal</li>
            <li>• Logo akan ditampilkan di header, footer, sidebar admin, dan halaman loading</li>
            <li>• Perubahan logo akan langsung terlihat di seluruh halaman website</li>
          </ul>
        </div>
      </motion.div>

      {/* Preview Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass rounded-2xl p-6 sm:p-8 mt-6"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center">
            <ImageIcon className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div>
            <h2 className="text-foreground font-semibold text-lg">Preview Logo</h2>
            <p className="text-muted-foreground text-xs">Tampilan logo di berbagai ukuran</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          {/* Large */}
          <div className="text-center">
            <div className="glass-strong rounded-xl p-4 flex items-center justify-center h-24 mb-2">
              <img
                src={currentLogo}
                alt="Large preview"
                className="h-16 max-w-full object-contain"
                onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-new.png'; }}
              />
            </div>
            <p className="text-muted-foreground text-xs">Besar (h-16)</p>
          </div>

          {/* Medium */}
          <div className="text-center">
            <div className="glass-strong rounded-xl p-4 flex items-center justify-center h-24 mb-2">
              <img
                src={currentLogo}
                alt="Medium preview"
                className="h-10 max-w-full object-contain"
                onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-new.png'; }}
              />
            </div>
            <p className="text-muted-foreground text-xs">Sedang (h-10)</p>
          </div>

          {/* Small */}
          <div className="text-center">
            <div className="glass-strong rounded-xl p-4 flex items-center justify-center h-24 mb-2">
              <img
                src={currentLogo}
                alt="Small preview"
                className="h-8 max-w-full object-contain"
                onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-new.png'; }}
              />
            </div>
            <p className="text-muted-foreground text-xs">Kecil (h-8)</p>
          </div>

          {/* Mini */}
          <div className="text-center">
            <div className="glass-strong rounded-xl p-4 flex items-center justify-center h-24 mb-2">
              <img
                src={currentLogo}
                alt="Mini preview"
                className="h-6 max-w-full object-contain"
                onError={(e) => { (e.target as HTMLImageElement).src = '/nexvo-logo-new.png'; }}
              />
            </div>
            <p className="text-muted-foreground text-xs">Mini (h-6)</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
