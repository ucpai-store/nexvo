import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { signToken, generateUserId, generateReferralCode } from '@/lib/auth';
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

    // ── Verify that BOTH WhatsApp and Email OTPs were pre-verified ──
    const waKey = `pre_otp_wa_${cleanWhatsapp}`;
    const emKey = `pre_otp_em_${email.toLowerCase()}`;

    const waRecord = await db.systemSettings.findUnique({ where: { key: waKey } });
    const emRecord = await db.systemSettings.findUnique({ where: { key: emKey } });

    if (!waRecord) {
      return NextResponse.json(
        { success: false, error: 'WhatsApp belum diverifikasi. Silakan verifikasi OTP WhatsApp Anda terlebih dahulu.' },
        { status: 400 }
      );
    }

    if (!emRecord) {
      return NextResponse.json(
        { success: false, error: 'Email belum diverifikasi. Silakan verifikasi OTP email Anda terlebih dahulu.' },
        { status: 400 }
      );
    }

    const waData = JSON.parse(waRecord.value);
    const emData = JSON.parse(emRecord.value);

    if (!waData.verified) {
      return NextResponse.json(
        { success: false, error: 'OTP WhatsApp belum diverifikasi. Silakan verifikasi terlebih dahulu.' },
        { status: 400 }
      );
    }

    if (!emData.verified) {
      return NextResponse.json(
        { success: false, error: 'OTP email belum diverifikasi. Silakan verifikasi terlebih dahulu.' },
        { status: 400 }
      );
    }

    // Check if whatsapp already exists
    const existingWhatsapp = await db.user.findUnique({ where: { whatsapp: cleanWhatsapp } });
    if (existingWhatsapp && existingWhatsapp.isVerified) {
      return NextResponse.json(
        { success: false, error: 'Nomor WhatsApp sudah terdaftar' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingEmail = await db.user.findUnique({ where: { email } });
    if (existingEmail && existingEmail.isVerified) {
      return NextResponse.json(
        { success: false, error: 'Email sudah terdaftar' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 8);
    const userId = generateUserId();
    const userReferralCode = generateReferralCode();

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

    // Delete any existing unverified account with same whatsapp/email (from old flow)
    if (existingWhatsapp && !existingWhatsapp.isVerified) {
      await db.user.delete({ where: { id: existingWhatsapp.id } });
    }
    if (existingEmail && !existingEmail.isVerified) {
      // Might be same as above, check
      try {
        const check = await db.user.findUnique({ where: { email } });
        if (check && !check.isVerified) {
          await db.user.delete({ where: { id: check.id } });
        }
      } catch { /* ignore if already deleted */ }
    }

    // Create user with isVerified: true (both OTPs already verified!)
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
        isVerified: true, // Already verified via pre-registration OTP
        otpCode: null,
        otpExpiry: null,
        emailOtpCode: null,
        emailOtpExpiry: null,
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

    // Clean up pre-registration OTP records
    try {
      await db.systemSettings.deleteMany({
        where: {
          OR: [
            { key: waKey },
            { key: emKey },
          ],
        },
      });
    } catch { /* ignore cleanup errors */ }

    // Notify bot about new registration - include full account data
    // so the WA bot can send the account details to the user's WhatsApp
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
      message: `Registrasi berhasil! ID: ${user.userId}, Kode Referral: ${user.referralCode}`,
    });

    // Generate token for the user
    const token = signToken({ userId: user.id, type: 'user' });

    return NextResponse.json({
      success: true,
      data: {
        token,
        requiresVerification: false, // Already verified!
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
        message: 'Registrasi berhasil! Akun Anda telah aktif.',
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
