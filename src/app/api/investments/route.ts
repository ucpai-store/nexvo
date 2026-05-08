import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';
import { creditReferralBonuses } from '@/lib/referral-bonus';

// GET: List user's investments
export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Tidak terautentikasi' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const where: { userId: string; status?: string } = { userId: user.id };
    if (status) where.status = status;

    const [investments, total] = await Promise.all([
      db.investment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          package: {
            select: {
              name: true,
              profitRate: true,
              contractDays: true,
            },
          },
        },
      }),
      db.investment.count({ where }),
    ]);

    // Calculate summary stats
    const activeInvestments = await db.investment.findMany({
      where: { userId: user.id, status: 'active' },
    });

    const totalActiveAmount = activeInvestments.reduce((sum, inv) => sum + inv.amount, 0);
    const totalDailyProfit = activeInvestments.reduce((sum, inv) => sum + inv.dailyProfit, 0);
    const totalProfitEarned = await db.investment.aggregate({
      where: { userId: user.id },
      _sum: { totalProfitEarned: true },
    });

    return NextResponse.json({
      success: true,
      data: investments.map((inv) => ({
        id: inv.id,
        amount: inv.amount,
        dailyProfit: inv.dailyProfit,
        totalProfitEarned: inv.totalProfitEarned,
        status: inv.status,
        startDate: inv.startDate,
        endDate: inv.endDate,
        lastProfitDate: inv.lastProfitDate,
        package: inv.package,
        createdAt: inv.createdAt,
      })),
      summary: {
        totalActiveAmount,
        totalDailyProfit,
        totalProfitEarned: totalProfitEarned._sum.totalProfitEarned || 0,
        activeCount: activeInvestments.length,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get investments error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}

// POST: Create new investment
export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Tidak terautentikasi' },
        { status: 401 }
      );
    }

    if (user.isSuspended) {
      return NextResponse.json(
        { success: false, error: 'Akun ditangguhkan' },
        { status: 403 }
      );
    }

    if (!user.isVerified) {
      return NextResponse.json(
        { success: false, error: 'Email belum diverifikasi. Silakan verifikasi email terlebih dahulu.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { packageId } = body;

    if (!packageId) {
      return NextResponse.json(
        { success: false, error: 'Paket investasi wajib dipilih' },
        { status: 400 }
      );
    }

    // Get package details
    const pkg = await db.investmentPackage.findUnique({
      where: { id: packageId },
    });

    if (!pkg || !pkg.isActive) {
      return NextResponse.json(
        { success: false, error: 'Paket investasi tidak valid atau tidak aktif' },
        { status: 400 }
      );
    }

    // Check user balance
    // Need to get full user data including mainBalance
    const fullUser = await db.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        userId: true,
        name: true,
        mainBalance: true,
        profitBalance: true,
        referredBy: true,
      },
    });

    if (!fullUser) {
      return NextResponse.json(
        { success: false, error: 'User tidak ditemukan' },
        { status: 404 }
      );
    }

    if (fullUser.mainBalance < pkg.amount) {
      return NextResponse.json(
        {
          success: false,
          error: `Saldo tidak mencukupi. Saldo Anda: Rp ${Math.floor(fullUser.mainBalance).toLocaleString('id-ID')}, dibutuhkan: Rp ${Math.floor(pkg.amount).toLocaleString('id-ID')}`,
        },
        { status: 400 }
      );
    }

    // Calculate investment details
    const dailyProfit = pkg.amount * (pkg.profitRate / 100);
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + pkg.contractDays);

    // Create investment and deduct balance in a transaction
    const result = await db.$transaction(async (tx) => {
      // Deduct from user's mainBalance
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          mainBalance: { decrement: pkg.amount },
        },
      });

      // Create investment record
      const investment = await tx.investment.create({
        data: {
          userId: user.id,
          packageId: pkg.id,
          amount: pkg.amount,
          dailyProfit,
          totalProfitEarned: 0,
          status: 'active',
          startDate,
          endDate,
          lastProfitDate: null,
        },
        include: {
          package: {
            select: {
              name: true,
              profitRate: true,
              contractDays: true,
            },
          },
        },
      });

      // ── Credit referral bonuses to upline users ──
      await creditReferralBonuses(tx, user.id, pkg.amount, 'investment');

      return { investment, updatedUser };
    });

    return NextResponse.json({
      success: true,
      data: {
        id: result.investment.id,
        amount: result.investment.amount,
        dailyProfit: result.investment.dailyProfit,
        status: result.investment.status,
        startDate: result.investment.startDate,
        endDate: result.investment.endDate,
        package: result.investment.package,
        remainingBalance: result.updatedUser.mainBalance,
      },
      message: `Investasi ${pkg.name} berhasil! Profit harian: Rp ${Math.floor(dailyProfit).toLocaleString('id-ID')}`,
    }, { status: 201 });
  } catch (error) {
    console.error('Create investment error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
