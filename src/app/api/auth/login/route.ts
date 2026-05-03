import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { signToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { whatsapp, password } = body;

    if (!whatsapp || !password) {
      return NextResponse.json({ success: false, error: 'WhatsApp dan password wajib diisi' }, { status: 400 });
    }

    const user = await db.user.findUnique({ where: { whatsapp } });
    if (!user) {
      return NextResponse.json({ success: false, error: 'Akun tidak ditemukan' }, { status: 401 });
    }

    if (user.isSuspended) {
      return NextResponse.json({ success: false, error: 'Akun telah ditangguhkan' }, { status: 403 });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return NextResponse.json({ success: false, error: 'Password salah' }, { status: 401 });
    }

    const token = signToken({ userId: user.id, type: 'user' });

    return NextResponse.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          userId: user.userId,
          whatsapp: user.whatsapp,
          name: user.name,
          avatar: user.avatar,
          referralCode: user.referralCode,
          level: user.level,
          mainBalance: user.mainBalance,
          profitBalance: user.profitBalance,
          totalDeposit: user.totalDeposit,
          totalWithdraw: user.totalWithdraw,
          totalProfit: user.totalProfit,
          isSuspended: user.isSuspended,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
