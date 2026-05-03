import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    return NextResponse.json({ success: true, data: user });
  } catch (error) {
    console.error('Get profile error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const body = await request.json();
    const { name, password, oldPassword, avatar, whatsapp } = body;

    const updateData: { name?: string; password?: string; avatar?: string; whatsapp?: string } = {};

    if (name !== undefined) {
      updateData.name = name;
    }

    if (avatar !== undefined) {
      updateData.avatar = avatar;
    }

    if (whatsapp !== undefined) {
      updateData.whatsapp = whatsapp;
    }

    if (password) {
      if (password.length < 6) {
        return NextResponse.json({ success: false, error: 'Password minimal 6 karakter' }, { status: 400 });
      }
      // Verify old password
      if (!oldPassword) {
        return NextResponse.json({ success: false, error: 'Password lama wajib diisi' }, { status: 400 });
      }
      const fullUser = await db.user.findUnique({ where: { id: user.id } });
      if (!fullUser) {
        return NextResponse.json({ success: false, error: 'User tidak ditemukan' }, { status: 404 });
      }
      const isValid = await bcrypt.compare(oldPassword, fullUser.password);
      if (!isValid) {
        return NextResponse.json({ success: false, error: 'Password lama salah' }, { status: 401 });
      }
      updateData.password = await bcrypt.hash(password, 8);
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
