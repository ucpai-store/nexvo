import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateApiKey } from '@/lib/api-key';

// POST - Bot withdraw (requires API key)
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
    const { whatsapp, amount, bankName, accountNo, holderName } = body;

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

    if (!bankName || typeof bankName !== 'string' || bankName.trim().length === 0) {
      return NextResponse.json(
        { success: false, message: 'bankName is required' },
        { status: 400 }
      );
    }

    if (!accountNo || typeof accountNo !== 'string' || accountNo.trim().length === 0) {
      return NextResponse.json(
        { success: false, message: 'accountNo is required' },
        { status: 400 }
      );
    }

    if (!holderName || typeof holderName !== 'string' || holderName.trim().length === 0) {
      return NextResponse.json(
        { success: false, message: 'holderName is required' },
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

    // Validate balance
    if (user.mainBalance < amount) {
      return NextResponse.json(
        { success: false, message: 'Insufficient balance' },
        { status: 400 }
      );
    }

    // Calculate fee from system settings (default 10%)
    let feeRate = 0.1; // default 10%
    try {
      const feeSetting = await db.systemSettings.findUnique({
        where: { key: 'withdrawalFeeRate' },
      });
      if (feeSetting) {
        const parsed = parseFloat(feeSetting.value);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) {
          feeRate = parsed;
        }
      }
    } catch {
      // Use default fee rate
    }

    const fee = Math.round(amount * feeRate);
    const netAmount = amount - fee;

    if (netAmount <= 0) {
      return NextResponse.json(
        { success: false, message: 'Net amount after fee must be greater than 0' },
        { status: 400 }
      );
    }

    // Create withdrawal record
    // We need a bankId for the schema - use empty string since this is from bot
    const withdrawal = await db.withdrawal.create({
      data: {
        userId: user.id,
        bankId: 'bot-api',
        bankName: bankName.trim(),
        accountNo: accountNo.trim(),
        holderName: holderName.trim(),
        amount,
        fee,
        netAmount,
        status: 'pending',
        note: 'Created via bot API',
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        withdrawalId: withdrawal.id,
        amount: withdrawal.amount,
        fee: withdrawal.fee,
        netAmount: withdrawal.netAmount,
        status: withdrawal.status,
      },
    });
  } catch (error) {
    console.error('Bot withdraw error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
