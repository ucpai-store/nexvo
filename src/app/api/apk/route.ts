import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const apk = await db.apkFile.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!apk) {
      return NextResponse.json({ success: true, data: null });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: apk.id,
        fileName: apk.fileName,
        version: apk.version,
        fileSize: apk.fileSize,
        downloadUrl: `/api/upload?file=${encodeURIComponent(apk.filePath)}`,
      },
    });
  } catch (error) {
    console.error('Get APK error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
