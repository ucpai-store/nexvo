import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/auth';
import { isSmtpConfigured, verifySmtpConnection, sendOtpEmail, generateOtp } from '@/lib/email';

/**
 * Admin API: Test SMTP connection and optionally send a test OTP email.
 *
 * GET /api/admin/test-smtp - Check SMTP config status and verify connection
 * POST /api/admin/test-smtp - Send a test OTP email (body: { email: "test@email.com" })
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const configured = isSmtpConfigured();

    if (!configured) {
      return NextResponse.json({
        success: true,
        data: {
          configured: false,
          message: 'SMTP not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS in .env',
          host: process.env.SMTP_HOST || '(not set)',
          port: process.env.SMTP_PORT || '(not set)',
          user: process.env.SMTP_USER || '(not set)',
          fromEmail: process.env.SMTP_FROM_EMAIL || '(not set)',
        },
      });
    }

    // Try to verify connection
    const verifyResult = await verifySmtpConnection();

    return NextResponse.json({
      success: true,
      data: {
        configured: true,
        connected: verifyResult.success,
        message: verifyResult.success
          ? 'SMTP connection verified successfully!'
          : `SMTP connection failed: ${verifyResult.error}`,
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: process.env.SMTP_SECURE,
        user: process.env.SMTP_USER,
        fromEmail: process.env.SMTP_FROM_EMAIL,
      },
    });
  } catch (error) {
    console.error('Test SMTP error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      );
    }

    if (!isSmtpConfigured()) {
      return NextResponse.json(
        { success: false, error: 'SMTP not configured' },
        { status: 400 }
      );
    }

    // Generate a test OTP and send it
    const testOtp = generateOtp();
    const sent = await sendOtpEmail(email, testOtp, 'Test User');

    return NextResponse.json({
      success: sent,
      data: {
        sent,
        testOtp,
        email,
        message: sent
          ? `Test OTP (${testOtp}) sent to ${email}`
          : 'Failed to send test email. Check server logs.',
      },
    });
  } catch (error) {
    console.error('Test SMTP send error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
