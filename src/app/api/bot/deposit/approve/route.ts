import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateApiKey } from '@/lib/api-key';
import { creditReferralBonuses } from '@/lib/referral-bonus';

// PUT - Approve a pending deposit via bot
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

    // Approve deposit in a transaction
    const result = await db.$transaction(async (tx) => {
      // Update deposit status to approved
      const updatedDeposit = await tx.deposit.update({
        where: { id: deposit.id },
        data: {
          status: 'approved',
          note: note || '',
        },
      });

      // Increment user's mainBalance and totalDeposit
      const updatedUser = await tx.user.update({
        where: { id: deposit.userId },
        data: {
          mainBalance: { increment: deposit.amount },
          totalDeposit: { increment: deposit.amount },
        },
      });

      // Credit referral bonuses to upline users
      await creditReferralBonuses(tx, deposit.userId, deposit.amount, 'deposit');

      return { deposit: updatedDeposit, userNewBalance: updatedUser.mainBalance };
    });

    return NextResponse.json({
      success: true,
      data: {
        depositId: result.deposit.depositId,
        amount: result.deposit.amount,
        status: result.deposit.status,
        userNewBalance: result.userNewBalance,
      },
    });
  } catch (error) {
    console.error('Approve deposit error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
