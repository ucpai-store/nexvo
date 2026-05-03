import { NextRequest, NextResponse } from 'next/server';
import { writeFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { getAdminFromRequest, logAdminAction } from '@/lib/auth';
import { db } from '@/lib/db';

const UPLOAD_DIR = '/home/z/my-project/uploads';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('logo') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'File logo tidak ditemukan' }, { status: 400 });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, error: 'File terlalu besar (maks 5MB)' }, { status: 400 });
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({ success: false, error: 'Tipe file tidak diizinkan (hanya JPG, PNG, GIF, WebP, SVG)' }, { status: 400 });
    }

    // Ensure upload directory exists
    if (!existsSync(UPLOAD_DIR)) {
      const { mkdir } = await import('fs/promises');
      await mkdir(UPLOAD_DIR, { recursive: true });
    }

    // Get old logo and delete it
    const oldSetting = await db.systemSettings.findUnique({
      where: { key: 'site_logo' },
    });
    if (oldSetting?.value) {
      const oldFilename = oldSetting.value.split('/').pop();
      if (oldFilename) {
        const oldFilePath = path.join(UPLOAD_DIR, oldFilename);
        if (existsSync(oldFilePath)) {
          try {
            await unlink(oldFilePath);
          } catch {
            // Non-critical: continue even if delete fails
          }
        }
      }
    }

    // Generate unique filename
    const ext = path.extname(file.name) || '.png';
    const filename = `site-logo-${Date.now()}${ext}`;
    const filepath = path.join(UPLOAD_DIR, filename);

    // Write file
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filepath, buffer);

    // Store the logo URL in SystemSettings
    // The /api/logo route will serve this file dynamically
    const logoUrl = `/uploads/${filename}`;

    await db.systemSettings.upsert({
      where: { key: 'site_logo' },
      update: { value: logoUrl },
      create: { key: 'site_logo', value: logoUrl },
    });

    // Log admin action
    await logAdminAction(admin.id, 'UPDATE_LOGO', `Logo website diperbarui: ${logoUrl}`);

    return NextResponse.json({
      success: true,
      data: { url: logoUrl },
      message: 'Logo website berhasil diperbarui',
    });
  } catch (error) {
    console.error('Logo upload error:', error);
    return NextResponse.json({ success: false, error: 'Gagal mengunggah logo' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const setting = await db.systemSettings.findUnique({
      where: { key: 'site_logo' },
    });

    return NextResponse.json({
      success: true,
      data: { url: setting?.value || '/nexvo-logo-new.png' },
    });
  } catch (error) {
    console.error('Get logo error:', error);
    return NextResponse.json({ success: false, error: 'Gagal mengambil logo' }, { status: 500 });
  }
}
