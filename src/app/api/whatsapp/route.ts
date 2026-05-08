import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Get active WhatsApp admins (public)
export async function GET() {
  try {
    const admins = await db.whatsAppAdmin.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
      select: { id: true, name: true, phone: true, order: true },
    });
    return NextResponse.json({ success: true, data: admins });
  } catch (error) {
    console.error('Get public WhatsApp admins error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
