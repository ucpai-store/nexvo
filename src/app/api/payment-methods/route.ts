import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // qris, usdt

    // Allow qris, usdt, and crypto types
    const where: { isActive: boolean; type?: string } = { isActive: true };
    if (type && ['qris', 'usdt', 'crypto'].includes(type)) {
      where.type = type;
    }

    const paymentMethods = await db.paymentMethod.findMany({
      where,
      orderBy: { order: 'asc' },
    });

    return NextResponse.json({ success: true, data: paymentMethods });
  } catch (error) {
    console.error('Get payment methods error:', error);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
