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
 * Build a beautiful HTML email template for OTP verification.
 * ALL TEXT IN ENGLISH as required.
 */
function buildOtpEmailHtml(otp: string, userName?: string, purpose?: 'registration' | 'forgot-password'): string {
  const purposeText = purpose === 'forgot-password'
    ? 'reset your password'
    : 'verify your email address';

  const purposeTitle = purpose === 'forgot-password'
    ? 'Password Reset'
    : 'Email Verification';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NEXVO - ${purposeTitle}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
    body { margin: 0; padding: 0; background: #070B14; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    .email-wrapper { width: 100%; background: #070B14; padding: 40px 16px; }
    .email-container { max-width: 520px; margin: 0 auto; background: linear-gradient(145deg, #0D1321 0%, #070B14 100%); border-radius: 24px; overflow: hidden; border: 1px solid rgba(212,175,55,0.15); box-shadow: 0 24px 80px rgba(0,0,0,0.6), 0 0 60px rgba(212,175,55,0.05); }
    .header { background: linear-gradient(135deg, #D4AF37 0%, #F0D060 50%, #D4AF37 100%); padding: 32px 24px; text-align: center; position: relative; overflow: hidden; }
    .header::before { content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; background: radial-gradient(ellipse at center, rgba(255,255,255,0.15) 0%, transparent 60%); animation: none; }
    .header h1 { margin: 0; color: #070B14; font-size: 28px; font-weight: 800; letter-spacing: 4px; position: relative; z-index: 1; }
    .header p { margin: 4px 0 0; color: rgba(7,11,20,0.7); font-size: 13px; font-weight: 500; position: relative; z-index: 1; letter-spacing: 1px; text-transform: uppercase; }
    .shield-icon { width: 48px; height: 48px; margin: 0 auto 12px; background: rgba(7,11,20,0.15); border-radius: 12px; display: flex; align-items: center; justify-content: center; position: relative; z-index: 1; }
    .shield-icon svg { width: 28px; height: 28px; }
    .body-section { padding: 36px 28px; text-align: center; }
    .greeting { color: #e2e8f0; font-size: 17px; font-weight: 500; margin: 0 0 8px; }
    .greeting-name { color: #D4AF37; font-weight: 700; }
    .instructions { color: #94a3b8; font-size: 14px; line-height: 1.6; margin: 0 0 28px; }
    .otp-container { background: linear-gradient(135deg, rgba(212,175,55,0.12) 0%, rgba(212,175,55,0.04) 100%); border: 2px dashed rgba(212,175,55,0.35); border-radius: 16px; padding: 20px 28px; display: inline-block; margin: 0 auto; position: relative; }
    .otp-container::before { content: ''; position: absolute; inset: -1px; border-radius: 16px; background: linear-gradient(135deg, rgba(212,175,55,0.2), transparent, rgba(212,175,55,0.1)); z-index: -1; filter: blur(8px); }
    .otp-code { font-size: 42px; font-weight: 800; color: #D4AF37; letter-spacing: 12px; font-family: 'Courier New', 'Fira Code', monospace; text-shadow: 0 0 30px rgba(212,175,55,0.3); }
    .otp-label { color: #64748b; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; margin: 12px 0 0; font-weight: 600; }
    .expiry-notice { color: #94a3b8; font-size: 13px; margin: 24px 0 0; }
    .expiry-notice strong { color: #D4AF37; font-weight: 700; }
    .security-box { background: rgba(59,130,246,0.06); border: 1px solid rgba(59,130,246,0.15); border-radius: 12px; padding: 14px 18px; margin: 24px 0 0; text-align: left; }
    .security-box p { color: #64748b; font-size: 12px; margin: 0; line-height: 1.5; }
    .security-box .shield-text { color: #3b82f6; font-weight: 600; font-size: 12px; margin: 0 0 4px; display: flex; align-items: center; gap: 6px; }
    .divider { height: 1px; background: linear-gradient(90deg, transparent, rgba(212,175,55,0.15), transparent); margin: 0; }
    .footer { padding: 20px 28px; text-align: center; }
    .footer p { color: #475569; font-size: 11px; margin: 0 0 4px; line-height: 1.5; }
    .footer a { color: #D4AF37; text-decoration: none; }
    .footer .disclaimer { color: #334155; font-size: 10px; margin-top: 8px; }
    @media only screen and (max-width: 480px) {
      .email-wrapper { padding: 20px 8px; }
      .body-section { padding: 28px 20px; }
      .otp-code { font-size: 32px; letter-spacing: 8px; }
      .header h1 { font-size: 22px; }
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <div class="email-container">
      <!-- Header -->
      <div class="header">
        <div class="shield-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="#070B14" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
        <h1>NEXVO</h1>
        <p>${purposeTitle}</p>
      </div>

      <!-- Body -->
      <div class="body-section">
        <p class="greeting">
          Hello${userName ? `, <span class="greeting-name">${userName}</span>` : ''}!
        </p>
        <p class="instructions">
          You're receiving this email because you requested to <strong style="color:#e2e8f0">${purposeText}</strong> on your NEXVO account.<br>
          Please use the following verification code to complete the process:
        </p>

        <!-- OTP Code -->
        <div class="otp-container">
          <div class="otp-code">${otp}</div>
          <p class="otp-label">Verification Code</p>
        </div>

        <p class="expiry-notice">
          This code expires in <strong>5 minutes</strong>.
        </p>

        <!-- Security Notice -->
        <div class="security-box">
          <p class="shield-text">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            Security Notice
          </p>
          <p>If you did not request this code, please ignore this email. Your account is safe — no one can access it without this verification code.</p>
        </div>
      </div>

      <div class="divider"></div>

      <!-- Footer -->
      <div class="footer">
        <p>&copy; ${new Date().getFullYear()} NEXVO. All rights reserved.</p>
        <p>This is an automated message, please do not reply to this email.</p>
        <p class="disclaimer">For your security, never share this verification code with anyone. NEXVO will never ask for your code via phone, email, or chat.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Send OTP email to user.
 * Uses nodemailer with SMTP when configured.
 * Falls back to console logging in development.
 */
export async function sendOtpEmail(
  toEmail: string,
  otp: string,
  userName?: string,
  purpose?: 'registration' | 'forgot-password'
): Promise<boolean> {
  try {
    const transport = getTransporter();

    if (transport) {
      // Production: Send real email via SMTP
      const htmlBody = buildOtpEmailHtml(otp, userName, purpose);
      const subject = purpose === 'forgot-password'
        ? 'Password Reset Code - NEXVO'
        : 'Email Verification Code - NEXVO';

      const result = await transport.sendMail({
        from: `"${emailConfig.fromName}" <${emailConfig.fromEmail}>`,
        to: toEmail,
        subject,
        html: htmlBody,
      });

      console.log(`[EMAIL OTP] Sent to: ${toEmail}, MessageId: ${result.messageId}`);
      return true;
    }

    // Development mode: log to console
    console.log(`[EMAIL OTP - DEV] To: ${toEmail}, OTP: ${otp}, From: ${emailConfig.fromEmail}${userName ? `, User: ${userName}` : ''}`);
    console.log(`[EMAIL OTP - DEV] Subject: ${purpose === 'forgot-password' ? 'Password Reset Code' : 'Email Verification Code'} - NEXVO`);
    console.log(`[EMAIL OTP - DEV] Body: Your verification code is ${otp}. Valid for 5 minutes.`);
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
