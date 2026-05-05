import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Tidak terautentikasi' },
        { status: 401 }
      );
    }

    // Get full user data
    const fullUser = await db.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        userId: true,
        whatsapp: true,
        email: true,
        name: true,
        avatar: true,
        referralCode: true,
        level: true,
        mainBalance: true,
        profitBalance: true,
        totalDeposit: true,
        totalWithdraw: true,
        totalProfit: true,
        isSuspended: true,
        isVerified: true,
        createdAt: true,
      },
    });

    if (!fullUser) {
      return NextResponse.json(
        { success: false, error: 'User tidak ditemukan' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: fullUser });
  } catch (error) {
    console.error('Get user profile error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
