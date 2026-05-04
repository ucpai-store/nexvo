import nodemailer from 'nodemailer';

// Email configuration - set via environment variables
interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
  fromName: string;
}

const emailConfig: EmailConfig = {
  host: process.env.SMTP_HOST || '',
  port: parseInt(process.env.SMTP_PORT || '465'),
  secure: process.env.SMTP_SECURE === 'true',
  user: process.env.SMTP_USER || '',
  pass: process.env.SMTP_PASS || '',
  fromEmail: process.env.SMTP_FROM_EMAIL || 'adminnexvo@nexvo.id',
  fromName: process.env.SMTP_FROM_NAME || 'NEXVO',
};

// Lazy-initialized transporter
let transporter: nodemailer.Transporter | null = null;
let transportVerified = false;

function getTransporter(): nodemailer.Transporter | null {
  if (!emailConfig.host || !emailConfig.user || !emailConfig.pass) {
    console.warn('[EMAIL] SMTP not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS in .env');
    return null;
  }
  if (!transporter) {
    console.log(`[EMAIL] Creating SMTP transporter: ${emailConfig.host}:${emailConfig.port} (secure: ${emailConfig.secure})`);
    transporter = nodemailer.createTransport({
      host: emailConfig.host,
      port: emailConfig.port,
      secure: emailConfig.secure, // true for port 465, false for port 587
      auth: {
        user: emailConfig.user,
        pass: emailConfig.pass,
      },
      authMethod: 'LOGIN', // Hostinger requires LOGIN auth method (not default PLAIN)
      // TLS options for Hostinger and other strict SMTP servers
      tls: {
        // Do not fail on invalid certs (some servers need this)
        rejectUnauthorized: false,
        minVersion: 'TLSv1.2',
      },
      connectionTimeout: 15000, // 15 seconds
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return transporter;
}

/**
 * Generate a 6-digit OTP code
 */
export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Send OTP email to user.
 * Uses nodemailer with SMTP when configured.
 * Falls back to console logging in development.
 */
export async function sendOtpEmail(toEmail: string, otp: string, userName?: string): Promise<boolean> {
  try {
    const transport = getTransporter();

    if (transport) {
      // Production: Send real email via SMTP
      const htmlBody = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #070B14; border-radius: 16px; overflow: hidden; border: 1px solid rgba(212,175,55,0.2);">
          <div style="background: linear-gradient(135deg, #D4AF37, #B8962E); padding: 24px; text-align: center;">
            <h1 style="margin: 0; color: #070B14; font-size: 24px; font-weight: 700;">NEXVO</h1>
            <p style="margin: 4px 0 0; color: rgba(7,11,20,0.8); font-size: 14px;">Verifikasi Email</p>
          </div>
          <div style="padding: 32px 24px; text-align: center;">
            <p style="color: #e2e8f0; font-size: 16px; margin: 0 0 8px;">
              Halo${userName ? ` ${userName}` : ''},
            </p>
            <p style="color: #94a3b8; font-size: 14px; margin: 0 0 24px;">
              Berikut kode verifikasi Anda:
            </p>
            <div style="background: linear-gradient(135deg, rgba(212,175,55,0.15), rgba(212,175,55,0.05)); border: 2px dashed rgba(212,175,55,0.4); border-radius: 12px; padding: 16px; display: inline-block; margin: 0 auto;">
              <span style="font-size: 36px; font-weight: 700; color: #D4AF37; letter-spacing: 8px; font-family: 'Courier New', monospace;">${otp}</span>
            </div>
            <p style="color: #94a3b8; font-size: 12px; margin: 24px 0 0;">
              Kode ini berlaku selama <strong style="color: #D4AF37;">5 menit</strong>.
            </p>
            <p style="color: #64748b; font-size: 11px; margin: 12px 0 0;">
              Jika Anda tidak meminta kode ini, abaikan email ini.
            </p>
          </div>
          <div style="padding: 16px 24px; border-top: 1px solid rgba(255,255,255,0.05); text-align: center;">
            <p style="color: #475569; font-size: 10px; margin: 0;">
              &copy; ${new Date().getFullYear()} NEXVO. All rights reserved.<br>
              Email ini dikirim secara otomatis, mohon tidak membalas.
            </p>
          </div>
        </div>
      `;

      const result = await transport.sendMail({
        from: `"${emailConfig.fromName}" <${emailConfig.fromEmail}>`,
        to: toEmail,
        subject: 'Kode Verifikasi Email - NEXVO',
        html: htmlBody,
      });

      console.log(`[EMAIL OTP] Sent to: ${toEmail}, MessageId: ${result.messageId}`);
      return true;
    }

    // Development mode: log to console
    console.log(`[EMAIL OTP - DEV] To: ${toEmail}, OTP: ${otp}, From: ${emailConfig.fromEmail}${userName ? `, User: ${userName}` : ''}`);
    console.log(`[EMAIL OTP - DEV] Subject: Kode Verifikasi Email - NEXVO`);
    console.log(`[EMAIL OTP - DEV] Body: Kode verifikasi Anda adalah ${otp}. Berlaku selama 5 menit.`);
    return true;
  } catch (error) {
    console.error('Failed to send OTP email:', error);
    // Reset transporter on error so it gets recreated on next attempt
    transporter = null;
    transportVerified = false;
    return false;
  }
}

/**
 * Send a general email (for notifications, etc.)
 */
export async function sendEmail(
  toEmail: string,
  subject: string,
  htmlBody: string
): Promise<boolean> {
  try {
    const transport = getTransporter();

    if (transport) {
      await transport.sendMail({
        from: `"${emailConfig.fromName}" <${emailConfig.fromEmail}>`,
        to: toEmail,
        subject,
        html: htmlBody,
      });
      console.log(`[EMAIL] Sent to: ${toEmail}, Subject: ${subject}`);
      return true;
    }

    console.log(`[EMAIL - DEV] To: ${toEmail}, Subject: ${subject}`);
    return true;
  } catch (error) {
    console.error('Failed to send email:', error);
    transporter = null;
    transportVerified = false;
    return false;
  }
}

/**
 * Check if SMTP is configured
 */
export function isSmtpConfigured(): boolean {
  return !!(emailConfig.host && emailConfig.user && emailConfig.pass);
}

/**
 * Verify SMTP connection (useful for testing)
 */
export async function verifySmtpConnection(): Promise<{ success: boolean; error?: string }> {
  try {
    const transport = getTransporter();
    if (!transport) {
      return { success: false, error: 'SMTP not configured' };
    }

    await transport.verify();
    transportVerified = true;
    console.log('[EMAIL] SMTP connection verified successfully');
    return { success: true };
  } catch (error) {
    console.error('[EMAIL] SMTP verification failed:', error);
    transporter = null;
    transportVerified = false;
    return { success: false, error: String(error) };
  }
}
