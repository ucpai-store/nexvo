import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, otp, newPassword } = body;

    if (!email || !otp || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Email, kode OTP, dan password baru wajib diisi' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password minimal 6 karakter' },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Akun tidak ditemukan' },
        { status: 404 }
      );
    }

    // Verify OTP
    if (!user.emailOtpCode || !user.emailOtpExpiry) {
      return NextResponse.json(
        { success: false, error: 'Kode OTP belum dikirim. Silakan mulai ulang.' },
        { status: 400 }
      );
    }

    if (user.emailOtpCode !== otp) {
      return NextResponse.json(
        { success: false, error: 'Kode OTP salah' },
        { status: 400 }
      );
    }

    const now = new Date();
    if (now > user.emailOtpExpiry) {
      return NextResponse.json(
        { success: false, error: 'Kode OTP sudah kedaluwarsa. Silakan kirim ulang.' },
        { status: 400 }
      );
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 8);

    // Update password and clear OTP
    await db.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        emailOtpCode: null,
        emailOtpExpiry: null,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        message: 'Password berhasil diubah. Silakan login dengan password baru.',
      },
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
