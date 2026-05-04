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

/**
 * Send WhatsApp OTP via the bot notification system.
 * The bot polls GET /api/bot/send-otp or GET /api/bot/notifications
 * to retrieve the OTP and send it to the user's WhatsApp.
 */
async function sendWhatsappOtpViaBot(whatsapp: string, otp: string, userName: string): Promise<boolean> {
  try {
    // Create a bot notification so the WhatsApp bot can pick it up
    await notifyBot('otp_requested', {
      whatsapp,
      otp,
      userName,
    });
    console.log(`[WHATSAPP OTP] Notification created for: ${whatsapp}, OTP: ${otp}`);
    console.log(`[WHATSAPP OTP] The WhatsApp bot should poll GET /api/bot/notifications or GET /api/bot/send-otp?whatsapp=${whatsapp}`);
    return true;
  } catch (error) {
    console.error('Failed to send WhatsApp OTP via bot:', error);
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { whatsapp, email, password, referralCode } = body;

    // Validate required fields
    if (!whatsapp || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'WhatsApp, email, dan password wajib diisi' },
        { status: 400 }
      );
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { success: false, error: 'Format email tidak valid' },
        { status: 400 }
      );
    }

    // Validate WhatsApp number (Indonesian format)
    const cleanWhatsapp = whatsapp.replace(/[^0-9]/g, '');
    if (cleanWhatsapp.length < 10 || cleanWhatsapp.length > 15) {
      return NextResponse.json(
        { success: false, error: 'Nomor WhatsApp tidak valid' },
        { status: 400 }
      );
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password minimal 6 karakter' },
        { status: 400 }
      );
    }

    // Check if whatsapp already exists
    const existingWhatsapp = await db.user.findUnique({ where: { whatsapp: cleanWhatsapp } });
    if (existingWhatsapp) {
      return NextResponse.json(
        { success: false, error: 'Nomor WhatsApp sudah terdaftar' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingEmail = await db.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { success: false, error: 'Email sudah terdaftar' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 8);
    const userId = generateUserId();
    const userReferralCode = generateReferralCode();

    // Generate OTPs
    const whatsappOtp = generateOtp();
    const emailOtp = generateOtp();
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

    let referredBy: string | null = null;
    if (referralCode) {
      const referrer = await db.user.findUnique({ where: { referralCode } });
      if (!referrer) {
        return NextResponse.json(
          { success: false, error: 'Kode referral tidak valid' },
          { status: 400 }
        );
      }
      referredBy = referrer.userId;
    }

    // Create user with isVerified: false and OTP data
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
        otpCode: whatsappOtp,
        otpExpiry: otpExpiry,
        emailOtpCode: emailOtp,
        emailOtpExpiry: otpExpiry,
      },
    });

    // Create referral entry if referral code was used
    if (referralCode && referredBy) {
      const referrer = await db.user.findUnique({ where: { referralCode } });
      if (referrer) {
        await db.referral.create({
          data: {
            referrerId: referrer.id,
            referredId: user.id,
            level: 1,
            bonus: 0,
          },
        });
      }
    }

    // Send email OTP
    await sendOtpEmail(email, emailOtp);

    // Send WhatsApp OTP via bot
    await sendWhatsappOtpViaBot(cleanWhatsapp, whatsappOtp, user.name || user.userId);

    // Notify bot about new registration
    await notifyBot('register', {
      userId: user.id,
      userName: user.name || user.userId,
      whatsapp: cleanWhatsapp,
      email,
    });

    // Generate token for the user
    const token = signToken({ userId: user.id, type: 'user' });

    return NextResponse.json({
      success: true,
      data: {
        token,
        requiresVerification: true,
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
        message: 'OTP telah dikirim ke WhatsApp dan email Anda. Silakan verifikasi kedua OTP untuk mengaktifkan akun.',
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
