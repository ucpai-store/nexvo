import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateOtp, sendOtpEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Email wajib diisi' },
        { status: 400 }
      );
    }

    // Find user by email
    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Akun dengan email ini tidak ditemukan' },
        { status: 404 }
      );
    }

    // If already fully verified
    if (user.isVerified && !user.emailOtpCode) {
      return NextResponse.json(
        { success: false, error: 'Email sudah terverifikasi' },
        { status: 400 }
      );
    }

    // Generate new 6-digit OTP
    const emailOtp = generateOtp();
    const emailOtpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

    // Store OTP on user record
    await db.user.update({
      where: { id: user.id },
      data: { emailOtpCode: emailOtp, emailOtpExpiry },
    });

    // Send OTP email
    const emailSent = await sendOtpEmail(email, emailOtp, user.name || undefined);

    if (!emailSent) {
      return NextResponse.json(
        { success: false, error: 'Gagal mengirim OTP email. Silakan coba lagi.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        email: user.email,
        message: 'Kode OTP telah dikirim ke email Anda.',
      },
    });
  } catch (error) {
    console.error('Send email OTP error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
