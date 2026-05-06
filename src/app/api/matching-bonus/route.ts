import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';
import { getUserMatchingInfo, creditMatchingBonus } from '@/lib/matching-bonus';

// GET: Return user's matching bonus history + current matching info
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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    // Get matching info (current left/right omzet, potential bonus)
    const matchingInfo = await getUserMatchingInfo(user.id);

    // Get matching bonus history with pagination
    const [history, total] = await Promise.all([
      db.matchingBonus.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.matchingBonus.count({ where: { userId: user.id } }),
    ]);

    // Get matching config
    const config = await db.matchingConfig.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: 'desc' },
    });

    // Calculate totals from history
    const totals = await db.matchingBonus.aggregate({
      where: { userId: user.id },
      _sum: { amount: true, matchedOmzet: true },
      _count: true,
    });

    return NextResponse.json({
      success: true,
      data: {
        matchingInfo: {
          leftOmzet: matchingInfo.leftOmzet,
          rightOmzet: matchingInfo.rightOmzet,
          matchedOmzet: matchingInfo.matchedOmzet,
          potentialBonus: matchingInfo.potentialBonus,
          totalMatchingEarned: matchingInfo.totalMatchingEarned,
          leftMemberCount: matchingInfo.leftMemberCount,
          rightMemberCount: matchingInfo.rightMemberCount,
          levels: matchingInfo.levels,
        },
        config: config
          ? {
              level1: config.level1,
              level2: config.level2,
              level3: config.level3,
              level4: config.level4,
              level5: config.level5,
              isActive: config.isActive,
            }
          : {
              level1: 5,
              level2: 4,
              level3: 3,
              level4: 2,
              level5: 1,
              isActive: true,
            },
        history: history.map((h) => ({
          id: h.id,
          leftOmzet: h.leftOmzet,
          rightOmzet: h.rightOmzet,
          matchedOmzet: h.matchedOmzet,
          level: h.level,
          rate: h.rate,
          amount: h.amount,
          status: h.status,
          createdAt: h.createdAt,
        })),
        totals: {
          totalAmount: totals._sum.amount || 0,
          totalMatchedOmzet: totals._sum.matchedOmzet || 0,
          totalRecords: totals._count,
        },
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get matching bonus error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}

// POST: Claim/calculate matching bonus for current period
export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Tidak terautentikasi' },
        { status: 401 }
      );
    }

    // Check if user is suspended
    const fullUser = await db.user.findUnique({
      where: { id: user.id },
      select: { isSuspended: true },
    });

    if (fullUser?.isSuspended) {
      return NextResponse.json(
        { success: false, error: 'Akun Anda ditangguhkan' },
        { status: 403 }
      );
    }

    // Check if matching config is active
    const config = await db.matchingConfig.findFirst({
      where: { isActive: true },
    });

    if (!config) {
      return NextResponse.json(
        { success: false, error: 'Matching bonus sedang tidak aktif' },
        { status: 400 }
      );
    }

    // Calculate and credit matching bonus
    const result = await creditMatchingBonus(user.id);

    if (result.totalBonus <= 0) {
      return NextResponse.json({
        success: true,
        message: 'Tidak ada matching bonus yang bisa diklaim saat ini. Pastikan kedua kaki (kiri & kanan) memiliki omzet.',
        data: {
          totalBonus: 0,
          levels: result.levels,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: `Matching bonus sebesar Rp${result.totalBonus.toLocaleString('id-ID')} berhasil diklaim!`,
      data: {
        totalBonus: result.totalBonus,
        levels: result.levels,
      },
    });
  } catch (error) {
    console.error('Claim matching bonus error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
