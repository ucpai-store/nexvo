import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const activities = await db.liveActivity.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ success: true, data: activities });
  } catch (error) {
    console.error('Get admin live activities error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const body = await request.json();
    const { type, userName, amount, productName } = body;

    if (!type || !userName) {
      return NextResponse.json({ success: false, error: 'Type dan userName wajib diisi' }, { status: 400 });
    }

    const activity = await db.liveActivity.create({
      data: {
        type,
        userName,
        amount: parseFloat(String(amount || 0)),
        productName: productName || null,
        isFake: true,
      },
    });

    return NextResponse.json({ success: true, data: activity });
  } catch (error) {
    console.error('Create fake live activity error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
