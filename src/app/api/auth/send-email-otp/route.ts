import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateOtp, sendOtpEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'No account found with this email' },
        { status: 404 }
      );
    }

    if (user.isVerified && !user.emailOtpCode) {
      return NextResponse.json(
        { success: false, error: 'Email already verified' },
        { status: 400 }
      );
    }

    const emailOtp = generateOtp();
    const emailOtpExpiry = new Date(Date.now() + 5 * 60 * 1000);

    await db.user.update({
      where: { id: user.id },
      data: { emailOtpCode: emailOtp, emailOtpExpiry },
    });

    await sendOtpEmail(email, emailOtp, user.name || undefined, 'registration');

    return NextResponse.json({
      success: true,
      data: {
        email: user.email,
        message: 'OTP code has been sent to your email.',
      },
    });
  } catch (error) {
    console.error('Send email OTP error:', error);
    return NextResponse.json(
      { success: false, error: 'Server error occurred' },
      { status: 500 }
    );
  }
}
