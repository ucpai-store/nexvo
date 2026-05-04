import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { whatsapp, otp, type } = body;

    // Validate required fields
    if (!whatsapp || !otp || !type) {
      return NextResponse.json(
        { success: false, error: 'WhatsApp, OTP, dan tipe verifikasi wajib diisi' },
        { status: 400 }
      );
    }

    // Validate type
    if (type !== 'whatsapp' && type !== 'email') {
      return NextResponse.json(
        { success: false, error: 'Tipe verifikasi harus whatsapp atau email' },
        { status: 400 }
      );
    }

    // Find user by whatsapp
    const user = await db.user.findUnique({ where: { whatsapp } });
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Akun tidak ditemukan' },
        { status: 404 }
      );
    }

    const now = new Date();

    if (type === 'whatsapp') {
      // Verify WhatsApp OTP
      if (!user.otpCode || !user.otpExpiry) {
        return NextResponse.json(
          { success: false, error: 'OTP WhatsApp belum dikirim. Silakan kirim ulang OTP.' },
          { status: 400 }
        );
      }

      if (user.otpCode !== otp) {
        return NextResponse.json(
          { success: false, error: 'Kode OTP WhatsApp salah' },
          { status: 400 }
        );
      }

      if (now > user.otpExpiry) {
        return NextResponse.json(
          { success: false, error: 'Kode OTP WhatsApp sudah kedaluwarsa. Silakan kirim ulang.' },
          { status: 400 }
        );
      }

      // Clear WhatsApp OTP fields after successful verification
      // Check if email is also verified
      const emailVerified = !user.emailOtpCode || user.isVerified; // if emailOtpCode is cleared, email was verified
      const shouldBeFullyVerified = emailVerified && !user.emailOtpCode;

      await db.user.update({
        where: { id: user.id },
        data: {
          otpCode: null,
          otpExpiry: null,
          // Only set isVerified to true if email OTP is also cleared (meaning email was also verified)
          ...(shouldBeFullyVerified ? { isVerified: true } : {}),
        },
      });

      const updatedUser = await db.user.findUnique({ where: { id: user.id } });

      return NextResponse.json({
        success: true,
        data: {
          whatsappVerified: true,
          emailVerified: !updatedUser?.emailOtpCode,
          isVerified: updatedUser?.isVerified ?? false,
          message: updatedUser?.isVerified
            ? 'Verifikasi berhasil! Akun Anda telah aktif.'
            : 'OTP WhatsApp terverifikasi. Silakan verifikasi email Anda juga.',
        },
      });
    }

    if (type === 'email') {
      // Verify Email OTP
      if (!user.emailOtpCode || !user.emailOtpExpiry) {
        return NextResponse.json(
          { success: false, error: 'OTP email belum dikirim. Silakan kirim ulang OTP.' },
          { status: 400 }
        );
      }

      if (user.emailOtpCode !== otp) {
        return NextResponse.json(
          { success: false, error: 'Kode OTP email salah' },
          { status: 400 }
        );
      }

      if (now > user.emailOtpExpiry) {
        return NextResponse.json(
          { success: false, error: 'Kode OTP email sudah kedaluwarsa. Silakan kirim ulang.' },
          { status: 400 }
        );
      }

      // Check if WhatsApp OTP is also cleared (meaning WhatsApp was verified)
      const whatsappVerified = !user.otpCode;
      const shouldBeFullyVerified = whatsappVerified;

      await db.user.update({
        where: { id: user.id },
        data: {
          emailOtpCode: null,
          emailOtpExpiry: null,
          ...(shouldBeFullyVerified ? { isVerified: true } : {}),
        },
      });

      const updatedUser = await db.user.findUnique({ where: { id: user.id } });

      return NextResponse.json({
        success: true,
        data: {
          whatsappVerified: !updatedUser?.otpCode,
          emailVerified: true,
          isVerified: updatedUser?.isVerified ?? false,
          message: updatedUser?.isVerified
            ? 'Verifikasi berhasil! Akun Anda telah aktif.'
            : 'OTP email terverifikasi. Silakan verifikasi WhatsApp Anda juga.',
        },
      });
    }

    // Should never reach here due to type validation above
    return NextResponse.json(
      { success: false, error: 'Tipe verifikasi tidak valid' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
