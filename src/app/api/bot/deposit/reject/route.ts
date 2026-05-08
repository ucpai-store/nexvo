import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateApiKey } from '@/lib/api-key';

// PUT - Reject a pending deposit via bot
export async function PUT(request: NextRequest) {
  try {
    // Validate API key
    const apiKey = request.headers.get('x-api-key');
    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: 'API key is required in X-API-Key header' },
        { status: 401 }
      );
    }

    const isValid = await validateApiKey(apiKey);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid or inactive API key' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { depositId, note } = body;

    if (!depositId) {
      return NextResponse.json(
        { success: false, error: 'depositId is required' },
        { status: 400 }
      );
    }

    // Find the deposit - support both cuid and DP-XXXXXX format
    const deposit = depositId.startsWith('DP-')
      ? await db.deposit.findUnique({ where: { depositId } })
      : await db.deposit.findUnique({ where: { id: depositId } });
    if (!deposit) {
      return NextResponse.json(
        { success: false, error: 'Deposit not found' },
        { status: 404 }
      );
    }

    if (deposit.status !== 'pending') {
      return NextResponse.json(
        { success: false, error: 'Deposit is not pending' },
        { status: 400 }
      );
    }

    // Update deposit status to rejected
    const updatedDeposit = await db.deposit.update({
      where: { id: deposit.id },
      data: {
        status: 'rejected',
        note: note || '',
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        depositId: updatedDeposit.depositId,
        status: updatedDeposit.status,
      },
    });
  } catch (error) {
    console.error('Reject deposit error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
