import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { signToken, generateUserId, generateReferralCode } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { whatsapp, password, referralCode } = body;

    if (!whatsapp || !password) {
      return NextResponse.json({ success: false, error: 'WhatsApp dan password wajib diisi' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ success: false, error: 'Password minimal 6 karakter' }, { status: 400 });
    }

    // Check if whatsapp already exists
    const existingUser = await db.user.findUnique({ where: { whatsapp } });
    if (existingUser) {
      return NextResponse.json({ success: false, error: 'Nomor WhatsApp sudah terdaftar' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = generateUserId();
    const userReferralCode = generateReferralCode();

    let referredBy: string | null = null;
    if (referralCode) {
      const referrer = await db.user.findUnique({ where: { referralCode } });
      if (!referrer) {
        return NextResponse.json({ success: false, error: 'Kode referral tidak valid' }, { status: 400 });
      }
      referredBy = referrer.userId;
    }

    const user = await db.user.create({
      data: {
        userId,
        whatsapp,
        password: hashedPassword,
        referralCode: userReferralCode,
        referredBy,
        name: '',
        avatar: '',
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

    const token = signToken({ userId: user.id, type: 'user' });

    return NextResponse.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          userId: user.userId,
          whatsapp: user.whatsapp,
          name: user.name,
          referralCode: user.referralCode,
          level: user.level,
          mainBalance: user.mainBalance,
          profitBalance: user.profitBalance,
        },
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
