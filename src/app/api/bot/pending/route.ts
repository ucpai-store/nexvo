import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateApiKey } from '@/lib/api-key';

// GET - Returns all pending deposits and withdrawals for the bot to process
export async function GET(request: NextRequest) {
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

    // Query all pending deposits with user info
    const deposits = await db.deposit.findMany({
      where: { status: 'pending' },
      include: {
        user: {
          select: {
            id: true,
            userId: true,
            name: true,
            whatsapp: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Query all pending withdrawals with user info
    const withdrawals = await db.withdrawal.findMany({
      where: { status: 'pending' },
      include: {
        user: {
          select: {
            id: true,
            userId: true,
            name: true,
            whatsapp: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const pendingCount = deposits.length + withdrawals.length;

    return NextResponse.json({
      success: true,
      data: {
        deposits,
        withdrawals,
        pendingCount,
      },
    });
  } catch (error) {
    console.error('Get pending transactions error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
