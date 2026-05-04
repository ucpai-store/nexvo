import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateApiKey } from '@/lib/api-key';

// PUT - Reject a pending withdrawal via bot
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
    const { withdrawalId, note } = body;

    if (!withdrawalId) {
      return NextResponse.json(
        { success: false, error: 'withdrawalId is required' },
        { status: 400 }
      );
    }

    // Find the withdrawal
    const withdrawal = await db.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!withdrawal) {
      return NextResponse.json(
        { success: false, error: 'Withdrawal not found' },
        { status: 404 }
      );
    }

    if (withdrawal.status !== 'pending') {
      return NextResponse.json(
        { success: false, error: 'Withdrawal is not pending' },
        { status: 400 }
      );
    }

    // Reject withdrawal in a transaction - return amount to user's profitBalance
    const result = await db.$transaction(async (tx) => {
      // Update withdrawal status to rejected
      const updatedWithdrawal = await tx.withdrawal.update({
        where: { id: withdrawalId },
        data: {
          status: 'rejected',
          note: note || '',
        },
      });

      // Return the amount to user's profitBalance
      await tx.user.update({
        where: { id: withdrawal.userId },
        data: {
          profitBalance: { increment: withdrawal.amount },
        },
      });

      return updatedWithdrawal;
    });

    return NextResponse.json({
      success: true,
      data: {
        withdrawalId: result.id,
        status: result.status,
        returnedAmount: withdrawal.amount,
      },
    });
  } catch (error) {
    console.error('Reject withdrawal error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
