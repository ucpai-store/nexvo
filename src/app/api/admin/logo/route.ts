import { NextRequest, NextResponse } from 'next/server';
import { writeFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { getAdminFromRequest, logAdminAction } from '@/lib/auth';
import { db } from '@/lib/db';

const PUBLIC_DIR = '/home/z/my-project/public';
const STANDALONE_PUBLIC_DIR = '/home/z/my-project/.next/standalone/public';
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

    // Ensure public directory exists
    if (!existsSync(PUBLIC_DIR)) {
      const { mkdir } = await import('fs/promises');
      await mkdir(PUBLIC_DIR, { recursive: true });
    }

    // Get old logo and delete old custom logo files from public dir
    const oldSetting = await db.systemSettings.findUnique({
      where: { key: 'site_logo' },
    });
    if (oldSetting?.value && oldSetting.value.startsWith('/site-logo-')) {
      const oldFilename = oldSetting.value.split('/').pop();
      if (oldFilename) {
        // Delete from both public dirs
        for (const dir of [PUBLIC_DIR, STANDALONE_PUBLIC_DIR]) {
          const oldFilePath = path.join(dir, oldFilename);
          if (existsSync(oldFilePath)) {
            try { await unlink(oldFilePath); } catch { /* non-critical */ }
          }
        }
      }
    }

    // Generate unique filename
    const ext = path.extname(file.name) || '.png';
    const filename = `site-logo-${Date.now()}${ext}`;
    // Store the public path in the database (for backward compat)
    const publicPath = `/${filename}`;
    // Return URL through /api/files/ for no-cache serving
    const logoUrl = `/api/files/${filename}`;

    // Write file to both public directories
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    for (const dir of [PUBLIC_DIR, STANDALONE_PUBLIC_DIR]) {
      if (existsSync(dir)) {
        await writeFile(path.join(dir, filename), buffer);
      }
    }

    // Store the public path in SystemSettings (not the /api/files/ URL)
    // The getFileUrl utility will convert this to /api/files/ on the client side
    await db.systemSettings.upsert({
      where: { key: 'site_logo' },
      update: { value: publicPath },
      create: { key: 'site_logo', value: publicPath },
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
      data: { url: setting?.value || '/nexvo-logo-shield.png' },
    });
  } catch (error) {
    console.error('Get logo error:', error);
    return NextResponse.json({ success: false, error: 'Gagal mengambil logo' }, { status: 500 });
  }
}
