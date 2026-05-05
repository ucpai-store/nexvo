import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';
import { creditReferralBonuses } from '@/lib/referral-bonus';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      // Get single product
      const product = await db.product.findUnique({
        where: { id },
      });

      if (!product || !product.isActive) {
        return NextResponse.json({ success: false, error: 'Produk tidak ditemukan' }, { status: 404 });
      }

      return NextResponse.json({ success: true, data: product });
    }

    // Get all active products
    const products = await db.product.findMany({
      where: { isActive: true, isStopped: false },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: products });
  } catch (error) {
    console.error('Get products error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    if (user.isSuspended) {
      return NextResponse.json({ success: false, error: 'Akun ditangguhkan' }, { status: 403 });
    }

    const body = await request.json();
    const { action, productId, quantity } = body;

    if (action !== 'buy') {
      return NextResponse.json({ success: false, error: 'Action tidak valid' }, { status: 400 });
    }

    if (!productId || !quantity || quantity < 1) {
      return NextResponse.json({ success: false, error: 'Product ID dan jumlah wajib diisi' }, { status: 400 });
    }

    const product = await db.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive || product.isStopped) {
      return NextResponse.json({ success: false, error: 'Produk tidak tersedia' }, { status: 404 });
    }

    // Check quota
    const remainingQuota = product.quota - product.quotaUsed;
    if (quantity > remainingQuota) {
      return NextResponse.json({ success: false, error: 'Kuota produk tidak mencukupi' }, { status: 400 });
    }

    const totalPrice = product.price * quantity;

    // Check balance
    const fullUser = await db.user.findUnique({ where: { id: user.id } });
    if (!fullUser || fullUser.mainBalance < totalPrice) {
      return NextResponse.json({ success: false, error: 'Saldo tidak mencukupi' }, { status: 400 });
    }

    // Deduct balance, create purchase, update quota in a transaction
    const purchase = await db.$transaction(async (tx) => {
      // Deduct from main balance
      await tx.user.update({
        where: { id: user.id },
        data: { mainBalance: { decrement: totalPrice } },
      });

      // Update product quota
      await tx.product.update({
        where: { id: productId },
        data: { quotaUsed: { increment: quantity } },
      });

      // Create purchase
      const newPurchase = await tx.purchase.create({
        data: {
          userId: user.id,
          productId,
          quantity,
          totalPrice,
          status: 'active',
          profitEarned: 0,
        },
      });

      // Create live activity
      await tx.liveActivity.create({
        data: {
          type: 'purchase',
          userName: user.name || user.userId,
          amount: totalPrice,
          productName: product.name,
          isFake: false,
        },
      });

      // ── Credit referral bonuses to upline users ──
      await creditReferralBonuses(tx, user.id, totalPrice, 'purchase');

      return newPurchase;
    });

    // Get updated user balance
    const updatedUser = await db.user.findUnique({
      where: { id: user.id },
      select: { mainBalance: true, profitBalance: true },
    });

    return NextResponse.json({
      success: true,
      data: {
        purchase: {
          id: purchase.id,
          productId: purchase.productId,
          quantity: purchase.quantity,
          totalPrice: purchase.totalPrice,
          status: purchase.status,
          createdAt: purchase.createdAt,
        },
        remainingBalance: updatedUser?.mainBalance || 0,
      },
      message: `Pembelian ${product.name} berhasil!`,
    });
  } catch (error) {
    console.error('Buy product error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
