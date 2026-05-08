'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag, ChevronRight, Sparkles, Clock, TrendingUp, Package } from 'lucide-react';
import { useAppStore } from '@/stores/app-store';
import { useAuthStore } from '@/stores/auth-store';
import { formatRupiah } from '@/lib/auth';
import { getFileUrl } from '@/lib/file-url';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/lib/i18n';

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
}

type FilterTab = 'semua' | 'emas' | 'perak' | 'berlian';

/* ───────── Filter Config ───────── */
const filterTabKeys: { key: FilterTab; labelKey: string; icon: React.ElementType }[] = [
  { key: 'semua', labelKey: 'products.all', icon: ShoppingBag },
  { key: 'emas', labelKey: 'products.gold', icon: Sparkles },
  { key: 'perak', labelKey: 'products.silver', icon: Package },
  { key: 'berlian', labelKey: 'products.diamond', icon: TrendingUp },
];

function getCategoryFromPrice(price: number): FilterTab {
  if (price >= 5000000) return 'berlian';
  if (price >= 1000000) return 'emas';
  return 'perak';
}

/* ───────── Product Card ───────── */
function ProductCard({ product, onBuy, index, t }: { product: Product; onBuy: () => void; index: number; t: (key: string) => string }) {
  const quotaPercent = product.quota > 0 ? Math.round((product.quotaUsed / product.quota) * 100) : 0;
  const remaining = Math.max(product.quota - product.quotaUsed, 0);
  const category = getCategoryFromPrice(product.price);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.5 }}
      className="glass glow-gold rounded-2xl overflow-hidden group hover:glow-gold-strong transition-all duration-300 h-full flex flex-col"
    >
      {/* Banner */}
      <div className="relative h-40 sm:h-44 overflow-hidden">
        {product.banner ? (
          <img src={getFileUrl(product.banner)} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-card-gradient flex items-center justify-center">
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-[#D4AF37]/5 blur-3xl" />
            <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-[#1E3A5F]/20 blur-2xl" />
            <ShoppingBag className="w-12 h-12 text-[#D4AF37]/30" />
          </div>
        )}
        {/* Category Badge */}
        <div className="absolute top-3 left-3">
          <Badge className="bg-[#D4AF37]/20 text-[#D4AF37] border-[#D4AF37]/30 text-[10px] font-semibold capitalize backdrop-blur-sm">
            {category}
          </Badge>
        </div>
        {/* Profit Rate Badge */}
        <div className="absolute top-3 right-3">
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] font-semibold backdrop-blur-sm">
            +{product.profitRate}% / hari
          </Badge>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <h3 className="text-foreground font-semibold text-base sm:text-lg mb-2 line-clamp-1">
          {product.name}
        </h3>

        {/* Price */}
        <div className="text-2xl sm:text-3xl font-bold text-gold-gradient mb-3">
          {formatRupiah(product.price)}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="glass rounded-xl p-2.5 text-center">
            <Clock className="w-3.5 h-3.5 text-[#D4AF37] mx-auto mb-1" />
            <p className="text-foreground text-xs font-medium">{product.duration} {t('products.days')}</p>
            <p className="text-muted-foreground text-[10px]">{t('products.duration')}</p>
          </div>
          <div className="glass rounded-xl p-2.5 text-center">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400 mx-auto mb-1" />
            <p className="text-emerald-400 text-xs font-medium">{formatRupiah(product.estimatedProfit)}</p>
            <p className="text-muted-foreground text-[10px]">{t('products.estProfit')}</p>
          </div>
        </div>

        {/* Quota Bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground">{t('products.quotaFilled')}</span>
            <span className="text-foreground font-medium">{quotaPercent}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/5 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${quotaPercent}%` }}
              transition={{ duration: 1, delay: 0.3 + index * 0.08 }}
              className="h-full rounded-full bg-gold-gradient"
            />
          </div>
          <div className="flex items-center justify-between text-[10px] mt-1">
            <span className="text-muted-foreground">{t('products.remaining')}: {remaining}</span>
            <span className="text-muted-foreground">{product.quotaUsed}/{product.quota}</span>
          </div>
        </div>

        {/* Buy Button */}
        <Button
          onClick={onBuy}
          className="w-full bg-gold-gradient text-[#070B14] font-semibold rounded-xl hover:opacity-90 transition-all mt-auto h-11"
        >
          {t('products.buyNow')}
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </motion.div>
  );
}

/* ───────── Skeleton Card ───────── */
function SkeletonCard() {
  return (
    <div className="glass rounded-2xl overflow-hidden">
      <Skeleton className="h-40 sm:h-44 w-full" />
      <div className="p-4 sm:p-5 space-y-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-8 w-1/2" />
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-14 rounded-xl" />
          <Skeleton className="h-14 rounded-xl" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   PRODUCTS PAGE (Main Component)
   ═══════════════════════════════════════════ */
export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('semua');
  const { navigate } = useAppStore();
  const { token } = useAuthStore();
  const t = useT();

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setProducts(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredProducts = activeFilter === 'semua'
    ? products
    : products.filter((p) => getCategoryFromPrice(p.price) === activeFilter);

  const handleBuy = (product: Product) => {
    if (!token) {
      navigate('login');
    } else {
      navigate('product-detail', { productId: product.id });
    }
  };

  return (
    <div className="min-h-screen pb-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-4"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1">
          <span className="text-gold-gradient">{t("products.investmentProducts")}</span>
        </h1>
        <p className="text-muted-foreground text-sm">
          {t("products.selectProduct")}
        </p>
      </motion.div>

      {/* Filter Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="px-4 sm:px-6 lg:px-8 mb-6"
      >
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {filterTabKeys.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                activeFilter === tab.key
                  ? 'bg-[#D4AF37]/15 text-[#D4AF37] glow-gold'
                  : 'glass text-foreground/60 hover:text-foreground hover:bg-white/5'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {t(tab.labelKey)}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Products Grid */}
      <div className="px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product, i) => (
              <ProductCard
                key={product.id}
                product={product}
                onBuy={() => handleBuy(product)}
                index={i}
                t={t}
              />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass rounded-2xl p-8 sm:p-12 text-center"
          >
            <ShoppingBag className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-foreground font-semibold text-lg mb-2">{t("products.noProducts")}</h3>
            <p className="text-muted-foreground text-sm">
              {activeFilter !== 'semua'
                ? `${t('products.noCategory')} ${activeFilter}`
                : t('products.noProducts')}
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
