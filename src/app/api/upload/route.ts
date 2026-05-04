import { NextRequest, NextResponse } from 'next/server';
import { writeFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { getAdminFromRequest } from '@/lib/auth';

const PUBLIC_DIR = '/home/z/my-project/public';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];

export async function POST(request: NextRequest) {
  try {
    // Allow both admin and authenticated users
    const admin = await getAdminFromRequest(request);

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'File tidak ditemukan' }, { status: 400 });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, error: 'File terlalu besar (maks 10MB)' }, { status: 400 });
    }

    // Validate file type
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return NextResponse.json({ success: false, error: 'Tipe file tidak diizinkan (hanya JPG, PNG, GIF, WebP, SVG)' }, { status: 400 });
    }

    // Ensure public directory exists
    if (!existsSync(PUBLIC_DIR)) {
      const { mkdir } = await import('fs/promises');
      await mkdir(PUBLIC_DIR, { recursive: true });
    }

    // Generate unique filename
    const ext = path.extname(file.name) || '.png';
    const filename = `upload-${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
    const filePath = path.join(PUBLIC_DIR, filename);

    // Write file
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Return the URL path
    const url = `/${filename}`;

    return NextResponse.json({
      success: true,
      data: {
        url,
        filePath: url,
        fileName: file.name,
        fileSize: file.size,
      },
      message: 'File berhasil diunggah',
    });
  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json({ success: false, error: 'Gagal mengunggah file' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get('file');

    if (!filePath) {
      return NextResponse.json({ success: false, error: 'File path tidak ditemukan' }, { status: 400 });
    }

    // Security: only allow deleting files from public directory
    const fullPath = path.join(PUBLIC_DIR, path.basename(filePath));
    if (!fullPath.startsWith(PUBLIC_DIR)) {
      return NextResponse.json({ success: false, error: 'Invalid file path' }, { status: 400 });
    }

    if (existsSync(fullPath)) {
      await unlink(fullPath);
    }

    return NextResponse.json({ success: true, message: 'File berhasil dihapus' });
  } catch (error) {
    console.error('File delete error:', error);
    return NextResponse.json({ success: false, error: 'Gagal menghapus file' }, { status: 500 });
  }
}
