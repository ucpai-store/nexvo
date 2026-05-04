import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest, getAdminFromRequest } from '@/lib/auth';

// GET: List all active packages (ordered by `order`)
export async function GET() {
  try {
    const packages = await db.investmentPackage.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
      include: {
        _count: {
          select: { investments: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: packages.map((pkg) => ({
        id: pkg.id,
        name: pkg.name,
        amount: pkg.amount,
        profitRate: pkg.profitRate,
        contractDays: pkg.contractDays,
        isActive: pkg.isActive,
        order: pkg.order,
        totalInvestments: pkg._count.investments,
        dailyProfit: pkg.amount * (pkg.profitRate / 100),
        totalProfit: pkg.amount * (pkg.profitRate / 100) * pkg.contractDays,
      })),
    });
  } catch (error) {
    console.error('Get packages error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}

// POST: Seed default packages (admin only)
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak. Hanya admin yang dapat menambah paket.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, amount, profitRate, contractDays, order } = body;

    if (!name || !amount || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Nama dan jumlah paket wajib diisi' },
        { status: 400 }
      );
    }

    const pkg = await db.investmentPackage.create({
      data: {
        name,
        amount,
        profitRate: profitRate || 10,
        contractDays: contractDays || 90,
        order: order || 0,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, data: pkg }, { status: 201 });
  } catch (error) {
    console.error('Create package error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
