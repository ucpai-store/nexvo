import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';
import { notifyBot } from '@/lib/bot-notification';

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    if (user.isSuspended) {
      return NextResponse.json({ success: false, error: 'Akun ditangguhkan' }, { status: 403 });
    }

    const body = await request.json();
    const { amount, proofImage, paymentMethodId, paymentType, paymentName, paymentAccount } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json({ success: false, error: 'Jumlah deposit tidak valid' }, { status: 400 });
    }

    if (amount < 100000) {
      return NextResponse.json({ success: false, error: 'Minimal deposit Rp100.000' }, { status: 400 });
    }

    const deposit = await db.deposit.create({
      data: {
        userId: user.id,
        amount,
        proofImage: proofImage || '',
        paymentMethodId: paymentMethodId || null,
        paymentType: paymentType || '',
        paymentName: paymentName || '',
        paymentAccount: paymentAccount || '',
        status: 'pending',
        note: '',
      },
    });

    // Notify WhatsApp bot about new deposit for admin approval
    await notifyBot('deposit_pending', {
      depositId: deposit.id,
      userId: user.id,
      userName: user.name || user.userId,
      whatsapp: user.whatsapp,
      amount,
      paymentMethod: paymentName || paymentType || 'N/A',
      status: 'pending',
    });

    return NextResponse.json({ success: true, data: deposit });
  } catch (error) {
    console.error('Create deposit error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const where: { userId: string; status?: string } = { userId: user.id };
    if (status) where.status = status;

    const [deposits, total] = await Promise.all([
      db.deposit.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.deposit.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: deposits,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get deposits error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
