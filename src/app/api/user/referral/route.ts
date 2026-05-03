import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest, maskWhatsApp } from '@/lib/auth';
import { getAllSettings, getSetting } from '@/lib/settings';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    // Get referrals made by this user
    const referrals = await db.referral.findMany({
      where: { referrerId: user.id },
      include: {
        referred: {
          select: {
            userId: true,
            name: true,
            whatsapp: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const referralBonus = await getSetting('referral_bonus');

    const totalReferrals = referrals.length;
    const totalBonus = referrals.reduce((sum, r) => sum + r.bonus, 0);

    const referredUsers = referrals.map((r) => ({
      userId: r.referred.userId,
      name: r.referred.name || r.referred.userId,
      whatsapp: maskWhatsApp(r.referred.whatsapp),
      bonus: r.bonus,
      level: r.level,
      joinedAt: r.referred.createdAt,
    }));

    return NextResponse.json({
      success: true,
      data: {
        referralCode: user.referralCode,
        totalReferrals,
        totalBonus,
        referralBonus: parseFloat(referralBonus),
        referredUsers,
      },
    });
  } catch (error) {
    console.error('Get referral info error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
