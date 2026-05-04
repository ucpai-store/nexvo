import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const settings = await db.systemSettings.findMany({
      where: {
        key: { in: ['site_logo', 'site_name'] },
      },
    });

    const data: Record<string, string> = {};
    for (const s of settings) {
      data[s.key] = s.value;
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Get site settings error:', error);
    return NextResponse.json({
      success: true,
      data: {
        site_logo: '/nexvo-logo-shield.png',
        site_name: 'NEXVO',
      },
    });
  }
}
