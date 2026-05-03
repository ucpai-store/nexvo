import { NextRequest, NextResponse } from 'next/server';
import { writeFile, readFile } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { getUserFromRequest, getAdminFromRequest } from '@/lib/auth';

const UPLOAD_DIR = '/home/z/my-project/uploads';

export async function POST(request: NextRequest) {
  try {
    // Check auth - user or admin
    const user = await getUserFromRequest(request);
    const admin = await getAdminFromRequest(request);

    if (!user && !admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'File tidak ditemukan' }, { status: 400 });
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: 'Ukuran file maksimal 10MB' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique filename
    const ext = path.extname(file.name) || '.png';
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
    const filePath = path.join(UPLOAD_DIR, uniqueName);

    // Ensure upload directory exists
    if (!existsSync(UPLOAD_DIR)) {
      const { mkdirSync } = await import('fs');
      mkdirSync(UPLOAD_DIR, { recursive: true });
    }

    await writeFile(filePath, buffer);

    const relativePath = uniqueName;

    return NextResponse.json({
      success: true,
      data: {
        fileName: file.name,
        filePath: relativePath,
        fileSize: file.size,
        url: `/api/upload?file=${encodeURIComponent(relativePath)}`,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const file = searchParams.get('file');

    if (!file) {
      return NextResponse.json({ success: false, error: 'Parameter file diperlukan' }, { status: 400 });
    }

    // Prevent directory traversal
    const sanitizedFile = path.basename(file);
    const filePath = path.join(UPLOAD_DIR, sanitizedFile);

    if (!existsSync(filePath)) {
      return NextResponse.json({ success: false, error: 'File tidak ditemukan' }, { status: 404 });
    }

    const fileBuffer = await readFile(filePath);

    // Determine content type
    const ext = path.extname(filePath).toLowerCase();
    const contentTypes: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.pdf': 'application/pdf',
      '.apk': 'application/vnd.android.package-archive',
    };

    const contentType = contentTypes[ext] || 'application/octet-stream';

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('Serve file error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
