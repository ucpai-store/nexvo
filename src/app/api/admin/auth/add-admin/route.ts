import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { getAdminFromRequest, logAdminAction } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ success: false, error: 'Tidak terautentikasi' }, { status: 401 });
    }

    // Only super_admin can add new admins
    if (admin.role !== 'super_admin') {
      return NextResponse.json({ success: false, error: 'Hanya Super Admin yang bisa menambah admin baru' }, { status: 403 });
    }

    const body = await request.json();
    const { username, email, password, name } = body;

    if (!username || !email || !password || !name) {
      return NextResponse.json({ success: false, error: 'Semua field wajib diisi' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ success: false, error: 'Password minimal 6 karakter' }, { status: 400 });
    }

    // Check if username or email already exists
    const existingAdmin = await db.admin.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
    });

    if (existingAdmin) {
      return NextResponse.json({ 
        success: false, 
        error: existingAdmin.username === username ? 'Username sudah digunakan' : 'Email sudah digunakan' 
      }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 8);
    const newAdmin = await db.admin.create({
      data: {
        username,
        email,
        password: hashedPassword,
        name,
        role: 'admin',
      },
    });

    await logAdminAction(admin.id, 'ADD_ADMIN', `Created new admin: ${username} (${email})`);

    return NextResponse.json({
      success: true,
      data: {
        id: newAdmin.id,
        username: newAdmin.username,
        email: newAdmin.email,
        name: newAdmin.name,
        role: newAdmin.role,
      },
    });
  } catch (error) {
    console.error('Add admin error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
