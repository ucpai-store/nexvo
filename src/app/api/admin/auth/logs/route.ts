import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    const logs = await db.adminLog.findMany({
      where: { adminId: admin.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
      include: {
        admin: {
          select: { name: true, username: true },
        },
      },
    });

    // If super_admin, can see all logs
    let allLogs = logs;
    if (admin.role === 'super_admin') {
      allLogs = await db.adminLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          admin: {
            select: { name: true, username: true },
          },
        },
      });
    }

    const total = admin.role === 'super_admin'
      ? await db.adminLog.count()
      : await db.adminLog.count({ where: { adminId: admin.id } });

    return NextResponse.json({
      success: true,
      data: allLogs,
      total,
    });
  } catch (error) {
    console.error('Admin logs error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
