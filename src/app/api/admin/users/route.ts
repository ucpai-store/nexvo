import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const where: {
      OR?: Array<{ userId?: { contains: string }; whatsapp?: { contains: string }; name?: { contains: string } }>;
    } = {};

    if (search) {
      where.OR = [
        { userId: { contains: search } },
        { whatsapp: { contains: search } },
        { name: { contains: search } },
      ];
    }

    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        select: {
          id: true, userId: true, whatsapp: true, name: true, avatar: true,
          referralCode: true, level: true, mainBalance: true, profitBalance: true,
          totalDeposit: true, totalWithdraw: true, totalProfit: true, isSuspended: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.user.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get admin users error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const body = await request.json();
    const { id, action, mainBalance, profitBalance, amount } = body;

    if (!id || !action) {
      return NextResponse.json({ success: false, error: 'ID dan action wajib diisi' }, { status: 400 });
    }

    const user = await db.user.findUnique({ where: { id } });
    if (!user) {
      return NextResponse.json({ success: false, error: 'User tidak ditemukan' }, { status: 404 });
    }

    let updatedUser;

    switch (action) {
      case 'edit-saldo': {
        const data: { mainBalance?: number; profitBalance?: number } = {};
        if (mainBalance !== undefined) data.mainBalance = parseFloat(String(mainBalance));
        if (profitBalance !== undefined) data.profitBalance = parseFloat(String(profitBalance));
        updatedUser = await db.user.update({ where: { id }, data });
        break;
      }
      case 'add-saldo': {
        const addAmount = parseFloat(String(amount || 0));
        if (addAmount <= 0) {
          return NextResponse.json({ success: false, error: 'Jumlah harus lebih dari 0' }, { status: 400 });
        }
        updatedUser = await db.user.update({
          where: { id },
          data: { mainBalance: { increment: addAmount } },
        });
        break;
      }
      case 'reduce-saldo': {
        const reduceAmount = parseFloat(String(amount || 0));
        if (reduceAmount <= 0) {
          return NextResponse.json({ success: false, error: 'Jumlah harus lebih dari 0' }, { status: 400 });
        }
        if (user.mainBalance < reduceAmount) {
          return NextResponse.json({ success: false, error: 'Saldo tidak mencukupi' }, { status: 400 });
        }
        updatedUser = await db.user.update({
          where: { id },
          data: { mainBalance: { decrement: reduceAmount } },
        });
        break;
      }
      case 'suspend': {
        updatedUser = await db.user.update({
          where: { id },
          data: { isSuspended: !user.isSuspended },
        });
        break;
      }
      default:
        return NextResponse.json({ success: false, error: 'Action tidak valid' }, { status: 400 });
    }

    return NextResponse.json({ success: true, data: updatedUser });
  } catch (error) {
    console.error('Update admin user error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
