import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { signToken, generateUserId, generateReferralCode } from '@/lib/auth';
import { generateOtp, sendOtpEmail } from '@/lib/email';
import { notifyBot } from '@/lib/bot-notification';

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { whatsapp, email, password, referralCode } = body;

    // Validate required fields
    if (!whatsapp || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'WhatsApp, email, and password are required' },
        { status: 400 }
      );
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { success: false, error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Validate WhatsApp number (Indonesian format)
    const cleanWhatsapp = whatsapp.replace(/[^0-9]/g, '');
    if (cleanWhatsapp.length < 10 || cleanWhatsapp.length > 15) {
      return NextResponse.json(
        { success: false, error: 'Invalid WhatsApp number' },
        { status: 400 }
      );
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Check if whatsapp already exists
    const existingWhatsapp = await db.user.findUnique({ where: { whatsapp: cleanWhatsapp } });
    if (existingWhatsapp) {
      return NextResponse.json(
        { success: false, error: 'WhatsApp number already registered' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingEmail = await db.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { success: false, error: 'Email already registered' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 8);
    const userId = generateUserId();
    const userReferralCode = generateReferralCode();

    let referredBy: string | null = null;
    let referrerId: string | null = null;
    if (referralCode) {
      const referrer = await db.user.findUnique({ where: { referralCode } });
      if (!referrer) {
        return NextResponse.json(
          { success: false, error: 'Invalid referral code' },
          { status: 400 }
        );
      }

      // Check if referrer already has a direct (level-1) referral (max 1)
      const existingDirectReferrals = await db.referral.count({
        where: { referrerId: referrer.id, level: 1 },
      });
      if (existingDirectReferrals >= 1) {
        return NextResponse.json(
          { success: false, error: 'Kode referral sudah mencapai batas maksimal referensi langsung (1 orang)' },
          { status: 400 }
        );
      }

      referredBy = referrer.userId;
      referrerId = referrer.id;
    }

    // Generate email OTP for verification
    const emailOtp = generateOtp();
    const emailOtpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Create user with isVerified: false - requires email verification
    const user = await db.user.create({
      data: {
        userId,
        whatsapp: cleanWhatsapp,
        email,
        password: hashedPassword,
        referralCode: userReferralCode,
        referredBy,
        name: '',
        avatar: '',
        isVerified: false,
        otpCode: null,
        otpExpiry: null,
        emailOtpCode: emailOtp,
        emailOtpExpiry,
      },
    });

    // Create referral entries for the entire upline chain (up to 5 levels)
    if (referrerId) {
      // Level 1: direct referrer
      await db.referral.create({
        data: {
          referrerId: referrerId,
          referredId: user.id,
          level: 1,
          bonus: 0,
        },
      });

      // Walk up the upline chain for levels 2-5
      let currentUplineId: string | null = referrerId;
      let currentLevel = 2;

      while (currentUplineId && currentLevel <= 5) {
        // Find who referred this upline
        const uplineReferral = await db.referral.findFirst({
          where: { referredId: currentUplineId, level: 1 },
          select: { referrerId: true },
        });

        if (!uplineReferral) break;

        // Check if this referrer already has a referral entry for this new user
        const existingRef = await db.referral.findFirst({
          where: { referrerId: uplineReferral.referrerId, referredId: user.id },
        });

        if (!existingRef) {
          await db.referral.create({
            data: {
              referrerId: uplineReferral.referrerId,
              referredId: user.id,
              level: currentLevel,
              bonus: 0,
            },
          });
        }

        currentUplineId = uplineReferral.referrerId;
        currentLevel++;
      }
    }

    // Send email OTP for verification
    const emailSent = await sendOtpEmail(email, emailOtp, undefined, 'registration');

    // Notify bot about new registration
    try {
      await notifyBot('register', {
        userId: user.id,
        userDbId: user.userId,
        userName: user.name || user.userId,
        whatsapp: cleanWhatsapp,
        email,
        referralCode: user.referralCode,
        level: user.level,
        isVerified: user.isVerified,
        registeredAt: user.createdAt.toISOString(),
        message: `Registration successful! ID: ${user.userId}, Referral Code: ${user.referralCode}`,
      });
    } catch { /* ignore notification errors */ }

    // Generate token for the user (for OTP page access)
    const token = signToken({ userId: user.id, type: 'user' });

    return NextResponse.json({
      success: true,
      data: {
        token,
        requiresVerification: true,
        emailSent,
        user: {
          id: user.id,
          userId: user.userId,
          whatsapp: user.whatsapp,
          email: user.email,
          name: user.name,
          referralCode: user.referralCode,
          level: user.level,
          mainBalance: user.mainBalance,
          profitBalance: user.profitBalance,
          isVerified: user.isVerified,
        },
        message: emailSent
          ? 'Registration successful! A verification code has been sent to your email.'
          : 'Registration successful! However, we failed to send the verification email. Please resend.',
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { success: false, error: 'Server error occurred' },
      { status: 500 }
    );
  }
}
