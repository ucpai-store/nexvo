import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { signToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { whatsapp, email, password } = body;

    // Allow login with either whatsapp or email
    if ((!whatsapp && !email) || !password) {
      return NextResponse.json(
        { success: false, error: 'WhatsApp/email and password are required' },
        { status: 400 }
      );
    }

    // Find user by whatsapp or email
    let user;
    if (whatsapp) {
      user = await db.user.findUnique({ where: { whatsapp } });
    } else if (email) {
      user = await db.user.findUnique({ where: { email } });
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Account not found' },
        { status: 401 }
      );
    }

    if (user.isSuspended) {
      return NextResponse.json(
        { success: false, error: 'Account has been suspended' },
        { status: 403 }
      );
    }

    if (!user.isVerified) {
      return NextResponse.json(
        { success: false, error: 'Email not verified. Please check your email for the verification code.', code: 'EMAIL_NOT_VERIFIED', email: user.email },
        { status: 403 }
      );
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { success: false, error: 'Incorrect password' },
        { status: 401 }
      );
    }

    const token = signToken({ userId: user.id, type: 'user' });

    return NextResponse.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          userId: user.userId,
          whatsapp: user.whatsapp,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          referralCode: user.referralCode,
          level: user.level,
          mainBalance: user.mainBalance,
          profitBalance: user.profitBalance,
          totalDeposit: user.totalDeposit,
          totalWithdraw: user.totalWithdraw,
          totalProfit: user.totalProfit,
          isSuspended: user.isSuspended,
          isVerified: user.isVerified,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'Server error occurred' },
      { status: 500 }
    );
  }
}
