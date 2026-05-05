import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

// Sponsor bonus percentages per level (5 levels deep)
const SPONSOR_BONUS_RATES: Record<number, number> = {
  1: 0.10, // 10%
  2: 0.05, // 5%
  3: 0.04, // 4%
  4: 0.03, // 3%
  5: 0.02, // 2%
};

/**
 * Trace upline chain from a user, 5 levels deep.
 */
async function getUplineChain(userInternalId: string, maxLevels: number = 5): Promise<{ id: string; level: number }[]> {
  const chain: { id: string; level: number }[] = [];
  let currentId = userInternalId;

  for (let level = 1; level <= maxLevels; level++) {
    const currentUser = await db.user.findUnique({
      where: { id: currentId },
      select: { referredBy: true },
    });

    if (!currentUser?.referredBy) break;

    const referrer = await db.user.findUnique({
      where: { userId: currentUser.referredBy },
      select: { id: true },
    });

    if (!referrer) break;

    chain.push({ id: referrer.id, level });
    currentId = referrer.id;
  }

  return chain;
}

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

      // ── Sponsor Bonus Distribution (5 levels deep) ──
      const uplineChain = await getUplineChain(user.id, 5);

      for (const upline of uplineChain) {
        const bonusRate = SPONSOR_BONUS_RATES[upline.level];
        if (!bonusRate) continue;

        const bonusAmount = totalPrice * bonusRate;

        // Credit bonus to upline's profitBalance
        await tx.user.update({
          where: { id: upline.id },
          data: {
            profitBalance: { increment: bonusAmount },
          },
        });

        // Create bonus log
        await tx.bonusLog.create({
          data: {
            userId: upline.id,
            fromUserId: user.id,
            type: 'sponsor',
            level: upline.level,
            amount: bonusAmount,
            description: `Bonus sponsor Level ${upline.level} dari pembelian ${product.name} oleh ${fullUser.name || fullUser.userId}`,
          },
        });
      }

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
