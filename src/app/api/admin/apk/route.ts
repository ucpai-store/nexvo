import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';
import { writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const UPLOAD_DIR = '/home/z/my-project/uploads';

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const version = formData.get('version') as string | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'File APK wajib diupload' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique filename
    const ext = path.extname(file.name) || '.apk';
    const uniqueName = `apk-${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
    const filePath = path.join(UPLOAD_DIR, uniqueName);

    // Ensure upload directory exists
    if (!existsSync(UPLOAD_DIR)) {
      const { mkdirSync } = await import('fs');
      mkdirSync(UPLOAD_DIR, { recursive: true });
    }

    await writeFile(filePath, buffer);

    // Deactivate previous APKs
    await db.apkFile.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    // Create new APK record
    const apk = await db.apkFile.create({
      data: {
        fileName: file.name,
        filePath: uniqueName,
        version: version || '1.0.0',
        fileSize: file.size,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, data: apk });
  } catch (error) {
    console.error('Upload APK error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
