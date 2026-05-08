/**
 * Email utility for NEXVO.
 * Sends OTP emails directly via the email micro-service (port 3031).
 * Falls back to file-based queue if the service is unavailable.
 */

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function buildOtpEmailHtml(otp: string, userName?: string, purpose?: 'registration' | 'forgot-password'): string {
  const purposeTitle = purpose === 'forgot-password' ? 'Password Reset' : 'Email Verification';
  const purposeText = purpose === 'forgot-password' ? 'reset your password' : 'verify your email address';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>NEXVO - ${purposeTitle}</title><style>body{margin:0;padding:0;background:#070B14;font-family:-apple-system,sans-serif;}.ew{width:100%;background:#070B14;padding:40px 16px;}.ec{max-width:520px;margin:0 auto;background:linear-gradient(145deg,#0D1321,#070B14);border-radius:24px;overflow:hidden;border:1px solid rgba(212,175,55,0.15);}.hdr{background:linear-gradient(135deg,#D4AF37,#F0D060,#D4AF37);padding:32px 24px;text-align:center;}.hdr h1{margin:0;color:#070B14;font-size:28px;font-weight:800;letter-spacing:4px;}.hdr p{margin:4px 0 0;color:rgba(7,11,20,0.7);font-size:13px;font-weight:500;letter-spacing:1px;text-transform:uppercase;}.bdy{padding:36px 28px;text-align:center;}.otpc{background:linear-gradient(135deg,rgba(212,175,55,0.12),rgba(212,175,55,0.04));border:2px dashed rgba(212,175,55,0.35);border-radius:16px;padding:20px 28px;display:inline-block;}.otp{font-size:42px;font-weight:800;color:#D4AF37;letter-spacing:12px;font-family:monospace;text-shadow:0 0 30px rgba(212,175,55,0.3);}.exp{color:#94a3b8;font-size:13px;margin:24px 0 0;}.exp strong{color:#D4AF37;}.ftr{padding:20px 28px;text-align:center;}.ftr p{color:#475569;font-size:11px;}</style></head><body><div class="ew"><div class="ec"><div class="hdr"><h1>NEXVO</h1><p>${purposeTitle}</p></div><div class="bdy"><p style="color:#e2e8f0;font-size:17px;">Hello${userName ? ` ${userName}` : ''}!</p><p style="color:#94a3b8;font-size:14px;">You requested to <strong style="color:#e2e8f0;">${purposeText}</strong> on your NEXVO account.</p><div class="otpc"><div class="otp">${otp}</div><p style="color:#64748b;font-size:11px;letter-spacing:2px;margin:12px 0 0;">VERIFICATION CODE</p></div><p class="exp">This code expires in <strong>5 minutes</strong>.</p></div><div class="ftr"><p>&copy; ${new Date().getFullYear()} NEXVO</p></div></div></div></body></html>`;
}

/**
 * Send email directly via the email micro-service (port 3031)
 * Falls back to file-based queue if service is unavailable
 */
async function sendViaEmailService(payload: {
  host: string; port: number; secure: boolean;
  user: string; pass: string;
  fromEmail: string; fromName: string;
  to: string; subject: string; html: string;
}): Promise<boolean> {
  try {
    const res = await fetch('http://localhost:3031/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    const result = await res.json();
    if (result.success) {
      console.log(`[EMAIL] ✅ Sent via email service: ${payload.to}`);
      return true;
    } else {
      console.error(`[EMAIL] ❌ Email service error: ${result.error}`);
      return false;
    }
  } catch (error: any) {
    console.error(`[EMAIL] ⚠️ Email service unavailable: ${error.message}`);
    return false;
  }
}

function queueEmailFallback(toEmail: string, subject: string, htmlBody: string): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fsModule = require('fs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pathModule = require('path');
    const queueDir = pathModule.join(process.cwd(), 'email-queue', 'pending');
    if (!fsModule.existsSync(queueDir)) fsModule.mkdirSync(queueDir, { recursive: true });
    const fileName = `email-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
    const host = process.env.SMTP_HOST || '';
    const user = process.env.SMTP_USER || '';
    const pass = process.env.SMTP_PASS || '';
    fsModule.writeFileSync(pathModule.join(queueDir, fileName), JSON.stringify({
      host,
      port: parseInt(process.env.SMTP_PORT || '465'),
      secure: process.env.SMTP_SECURE === 'true',
      user, pass,
      fromEmail: process.env.SMTP_FROM_EMAIL || user,
      fromName: process.env.SMTP_FROM_NAME || 'NEXVO',
      to: toEmail, subject, html: htmlBody,
      queuedAt: new Date().toISOString(),
    }), 'utf8');
    console.log(`[EMAIL] 📋 Queued (fallback): ${toEmail}`);
    return true;
  } catch (error) {
    console.error('[EMAIL] Queue fallback error:', error);
    return false;
  }
}

export async function sendOtpEmail(toEmail: string, otp: string, userName?: string, purpose?: 'registration' | 'forgot-password'): Promise<boolean> {
  const host = process.env.SMTP_HOST || '';
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';

  if (!host || !user || !pass) {
    console.log(`[EMAIL - DEV] To: ${toEmail}, OTP: ${otp} (no SMTP config)`);
    return true;
  }

  const subject = purpose === 'forgot-password' ? 'Password Reset Code - NEXVO' : 'Email Verification Code - NEXVO';
  const html = buildOtpEmailHtml(otp, userName, purpose);

  const payload = {
    host,
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: process.env.SMTP_SECURE === 'true',
    user, pass,
    fromEmail: process.env.SMTP_FROM_EMAIL || user,
    fromName: process.env.SMTP_FROM_NAME || 'NEXVO',
    to: toEmail, subject, html,
  };

  // Try email service first, fall back to queue
  const sent = await sendViaEmailService(payload);
  if (sent) return true;

  // Fallback to queue
  return queueEmailFallback(toEmail, subject, html);
}

export async function sendEmail(toEmail: string, subject: string, htmlBody: string): Promise<boolean> {
  const host = process.env.SMTP_HOST || '';
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';

  if (!host || !user || !pass) {
    console.log(`[EMAIL - DEV] To: ${toEmail}, Subject: ${subject} (no SMTP config)`);
    return true;
  }

  const payload = {
    host,
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: process.env.SMTP_SECURE === 'true',
    user, pass,
    fromEmail: process.env.SMTP_FROM_EMAIL || user,
    fromName: process.env.SMTP_FROM_NAME || 'NEXVO',
    to: toEmail, subject, html: htmlBody,
  };

  const sent = await sendViaEmailService(payload);
  if (sent) return true;

  return queueEmailFallback(toEmail, subject, htmlBody);
}

export function isSmtpConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function verifySmtpConnection(): Promise<{ success: boolean; error?: string }> {
  if (!isSmtpConfigured()) return { success: false, error: 'SMTP not configured' };

  try {
    const res = await fetch('http://localhost:3031/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '465'),
        secure: process.env.SMTP_SECURE === 'true',
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
        mode: 'verify',
      }),
      signal: AbortSignal.timeout(10000),
    });
    const result = await res.json();
    return { success: result.success, error: result.error };
  } catch (error: any) {
    return { success: false, error: `Email service unavailable: ${error.message}` };
  }
}
