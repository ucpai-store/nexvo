import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { getUserFromRequest, getAdminFromRequest } from '@/lib/auth';

const UPLOAD_DIR = '/home/z/my-project/public/uploads';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp']);

export async function POST(request: NextRequest) {
  try {
    // Authenticate — accept both user and admin tokens
    const user = await getUserFromRequest(request);
    const admin = await getAdminFromRequest(request);
    if (!user && !admin) {
      return NextResponse.json(
        { success: false, error: 'Tidak terautentikasi' },
        { status: 401 }
      );
    }

    // Parse the multipart form data
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: 'File tidak ditemukan' },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: 'Ukuran file maksimal 5MB' },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { success: false, error: 'File kosong' },
        { status: 400 }
      );
    }

    // Validate file extension
    const originalName = file.name || 'upload';
    const ext = path.extname(originalName).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { success: false, error: 'Tipe file tidak diizinkan. Hanya: jpg, jpeg, png, gif, webp' },
        { status: 400 }
      );
    }

    // Ensure the uploads directory exists
    if (!existsSync(UPLOAD_DIR)) {
      await mkdir(UPLOAD_DIR, { recursive: true });
    }

    // Generate a unique filename
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const filename = `${uniqueSuffix}${ext}`;
    const filePath = path.join(UPLOAD_DIR, filename);

    // Write the file to disk
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    // Build the URL path served by /api/files/[...path]
    const urlPath = `/files/uploads/${filename}`;

    return NextResponse.json({
      success: true,
      data: {
        url: urlPath,
        filePath: urlPath,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
