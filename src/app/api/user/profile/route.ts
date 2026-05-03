import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function PUT(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const body = await request.json();
    const { name, password } = body;

    const updateData: { name?: string; password?: string } = {};

    if (name !== undefined) {
      updateData.name = name;
    }

    if (password) {
      if (password.length < 6) {
        return NextResponse.json({ success: false, error: 'Password minimal 6 karakter' }, { status: 400 });
      }
      updateData.password = await bcrypt.hash(password, 10);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ success: false, error: 'Tidak ada data yang diupdate' }, { status: 400 });
    }

    const updatedUser = await db.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true, userId: true, whatsapp: true, name: true, avatar: true,
        referralCode: true, level: true, mainBalance: true, profitBalance: true,
        totalDeposit: true, totalWithdraw: true, totalProfit: true, isSuspended: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ success: true, data: updatedUser });
  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
