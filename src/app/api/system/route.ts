import { NextResponse } from 'next/server';
import { getAllSettings } from '@/lib/settings';

export async function GET() {
  try {
    const allSettings = await getAllSettings();

    // Only return public settings
    const publicSettings = {
      min_withdraw: allSettings.min_withdraw,
      withdraw_fee: allSettings.withdraw_fee,
      work_start: allSettings.work_start,
      work_end: allSettings.work_end,
      total_members: allSettings.total_members,
      total_transactions: allSettings.total_transactions,
      uptime: allSettings.uptime,
      satisfaction: allSettings.satisfaction,
      qris_image: allSettings.qris_image || '',
    };

    return NextResponse.json({ success: true, data: publicSettings });
  } catch (error) {
    console.error('Get system settings error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
