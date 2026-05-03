import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateApiKey } from '@/lib/api-key';

// POST - Bot deposit (requires API key)
export async function POST(request: NextRequest) {
  try {
    const apiKey = request.headers.get('x-api-key');
    if (!apiKey) {
      return NextResponse.json(
        { success: false, message: 'API key is required in X-API-Key header' },
        { status: 401 }
      );
    }

    const isValid = await validateApiKey(apiKey);
    if (!isValid) {
      return NextResponse.json(
        { success: false, message: 'Invalid or inactive API key' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { whatsapp, amount } = body;

    if (!whatsapp || typeof whatsapp !== 'string' || whatsapp.trim().length === 0) {
      return NextResponse.json(
        { success: false, message: 'whatsapp number is required' },
        { status: 400 }
      );
    }

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { success: false, message: 'Valid amount is required' },
        { status: 400 }
      );
    }

    // Find user by whatsapp
    const user = await db.user.findUnique({ where: { whatsapp: whatsapp.trim() } });
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Create deposit record with status "pending"
    const deposit = await db.deposit.create({
      data: {
        userId: user.id,
        amount,
        proofImage: '',
        status: 'pending',
        note: 'Created via bot API',
      },
    });

    // Create live activity
    await db.liveActivity.create({
      data: {
        type: 'deposit',
        userName: user.name || user.whatsapp,
        amount,
        isFake: false,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        depositId: deposit.id,
        amount: deposit.amount,
        status: deposit.status,
      },
    });
  } catch (error) {
    console.error('Bot deposit error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
