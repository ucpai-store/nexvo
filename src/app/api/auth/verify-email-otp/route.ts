import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * Verify email OTP for registration verification AND forgot-password flow.
 * - If purpose is 'forgot-password', only verifies OTP (doesn't change isVerified, doesn't clear OTP)
 * - Otherwise, sets isVerified: true on successful verification and clears OTP
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, otp, purpose } = body;

    if (!email || !otp) {
      return NextResponse.json(
        { success: false, error: 'Email and OTP code are required' },
        { status: 400 }
      );
    }

    // Find user by email
    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Account not found' },
        { status: 404 }
      );
    }

    // For forgot-password flow, skip the isVerified check
    const isForgotPassword = purpose === 'forgot-password';

    // If already verified and NOT forgot-password flow
    if (user.isVerified && !isForgotPassword) {
      return NextResponse.json(
        { success: false, error: 'Email already verified' },
        { status: 400 }
      );
    }

    // Check if email OTP exists
    if (!user.emailOtpCode || !user.emailOtpExpiry) {
      return NextResponse.json(
        { success: false, error: 'OTP code not sent yet. Please resend.' },
        { status: 400 }
      );
    }

    // Verify OTP
    if (user.emailOtpCode !== otp) {
      return NextResponse.json(
        { success: false, error: 'Invalid OTP code' },
        { status: 400 }
      );
    }

    const now = new Date();
    if (now > user.emailOtpExpiry) {
      return NextResponse.json(
        { success: false, error: 'OTP code has expired. Please resend.' },
        { status: 400 }
      );
    }

    // For forgot-password: don't clear OTP yet - the reset-password endpoint will clear it
    // For registration: mark as verified and clear OTP
    if (!isForgotPassword) {
      await db.user.update({
        where: { id: user.id },
        data: {
          isVerified: true,
          emailOtpCode: null,
          emailOtpExpiry: null,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        emailVerified: true,
        isVerified: isForgotPassword ? user.isVerified : true,
        message: isForgotPassword
          ? 'OTP verified. Please create a new password.'
          : 'Verification successful! Your account is now active.',
      },
    });
  } catch (error) {
    console.error('Verify email OTP error:', error);
    return NextResponse.json(
      { success: false, error: 'Server error occurred' },
      { status: 500 }
    );
  }
}
