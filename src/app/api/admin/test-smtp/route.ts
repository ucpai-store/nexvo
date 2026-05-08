import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/auth';
import { isSmtpConfigured, sendOtpEmail, generateOtp } from '@/lib/email';

/**
 * Admin API: Test SMTP configuration.
 * GET - Check SMTP config status (no network call, just checks env vars)
 * POST - Send a test OTP email (body: { email: "test@email.com" })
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

    return NextResponse.json({
      success: true,
      data: {
        configured,
        message: configured
          ? 'SMTP is configured. Use POST to send a test email.'
          : 'SMTP not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS in .env',
        host: process.env.SMTP_HOST || '(not set)',
        port: process.env.SMTP_PORT || '(not set)',
        secure: process.env.SMTP_SECURE || '(not set)',
        user: process.env.SMTP_USER || '(not set)',
        fromEmail: process.env.SMTP_FROM_EMAIL || '(not set)',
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
          : 'Failed to send test email. Check if email service is running on port 3031.',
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
