/**
 * NEXVO Email utility.
 * Uses a 3-tier email sending strategy:
 *   1. Try email micro-service (port 3031) via HTTP
 *   2. If that fails, try direct nodemailer SMTP connection
 *   3. If that also fails, queue to file for later retry
 *
 * SMTP config is read from environment variables:
 *   SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS,
 *   SMTP_FROM_EMAIL, SMTP_FROM_NAME
 */

import * as http from 'http';
import nodemailer from 'nodemailer';

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function buildOtpEmailHtml(otp: string, userName?: string, purpose?: 'registration' | 'forgot-password'): string {
  const purposeTitle = purpose === 'forgot-password' ? 'Password Reset' : 'Email Verification';
  const purposeText = purpose === 'forgot-password' ? 'reset your password' : 'verify your email address';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>NEXVO - ${purposeTitle}</title><style>body{margin:0;padding:0;background:#070B14;font-family:-apple-system,sans-serif;}.ew{width:100%;background:#070B14;padding:40px 16px;}.ec{max-width:520px;margin:0 auto;background:linear-gradient(145deg,#0D1321,#070B14);border-radius:24px;overflow:hidden;border:1px solid rgba(212,175,55,0.15);}.hdr{background:linear-gradient(135deg,#D4AF37,#F0D060,#D4AF37);padding:32px 24px;text-align:center;}.hdr h1{margin:0;color:#070B14;font-size:28px;font-weight:800;letter-spacing:4px;}.hdr p{margin:4px 0 0;color:rgba(7,11,20,0.7);font-size:13px;font-weight:500;letter-spacing:1px;text-transform:uppercase;}.bdy{padding:36px 28px;text-align:center;}.otpc{background:linear-gradient(135deg,rgba(212,175,55,0.12),rgba(212,175,55,0.04));border:2px dashed rgba(212,175,55,0.35);border-radius:16px;padding:20px 28px;display:inline-block;}.otp{font-size:42px;font-weight:800;color:#D4AF37;letter-spacing:12px;font-family:monospace;text-shadow:0 0 30px rgba(212,175,55,0.3);}.exp{color:#94a3b8;font-size:13px;margin:24px 0 0;}.exp strong{color:#D4AF37;}.ftr{padding:20px 28px;text-align:center;}.ftr p{color:#475569;font-size:11px;}</style></head><body><div class="ew"><div class="ec"><div class="hdr"><h1>NEXVO</h1><p>${purposeTitle}</p></div><div class="bdy"><p style="color:#e2e8f0;font-size:17px;">Hello${userName ? ` ${userName}` : ''}!</p><p style="color:#94a3b8;font-size:14px;">You requested to <strong style="color:#e2e8f0;">${purposeText}</strong> on your NEXVO account.</p><div class="otpc"><div class="otp">${otp}</div><p style="color:#64748b;font-size:11px;letter-spacing:2px;margin:12px 0 0;">VERIFICATION CODE</p></div><p class="exp">This code expires in <strong>5 minutes</strong>.</p></div><div class="ftr"><p>&copy; ${new Date().getFullYear()} NEXVO</p></div></div></div></body></html>`;
}

/* ------------------------------------------------------------------ */
/*  SMTP config helpers                                                */
/* ------------------------------------------------------------------ */

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
  fromName: string;
}

function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST || '';
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';
  if (!host || !user || !pass) return null;
  return {
    host,
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    secure: process.env.SMTP_SECURE !== 'false', // default true
    user,
    pass,
    fromEmail: process.env.SMTP_FROM_EMAIL || user,
    fromName: process.env.SMTP_FROM_NAME || 'NEXVO',
  };
}

/* ------------------------------------------------------------------ */
/*  Tier 1: Email micro-service (HTTP POST to port 3031)               */
/* ------------------------------------------------------------------ */

function httpPost(port: number, data: Record<string, unknown>): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    const postData = JSON.stringify(data);
    const options = {
      hostname: '127.0.0.1',
      port,
      path: '/',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
      timeout: 15000,
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          resolve({ success: false, error: `Invalid response: ${body.substring(0, 100)}` });
        }
      });
    });

    req.on('error', (err) => {
      resolve({ success: false, error: `Email service unavailable: ${err.message}` });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({ success: false, error: 'Email service timeout' });
    });

    req.write(postData);
    req.end();
  });
}

async function sendViaMicroService(
  config: SmtpConfig,
  to: string,
  subject: string,
  html: string,
): Promise<boolean> {
  try {
    const result = await httpPost(3031, {
      host: config.host,
      port: config.port,
      secure: config.secure,
      user: config.user,
      pass: config.pass,
      fromEmail: config.fromEmail,
      fromName: config.fromName,
      to,
      subject,
      html,
    });

    if (result.success) {
      console.log(`[EMAIL] ✅ Sent via micro-service to ${to}`);
      return true;
    }

    console.error(`[EMAIL] ❌ Micro-service error: ${result.error}`);
    return false;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[EMAIL] ⚠️ Micro-service call failed: ${msg}`);
    return false;
  }
}

/* ------------------------------------------------------------------ */
/*  Tier 2: Direct nodemailer SMTP                                     */
/* ------------------------------------------------------------------ */

async function sendViaDirectSmtp(
  config: SmtpConfig,
  to: string,
  subject: string,
  html: string,
): Promise<boolean> {
  console.log(`[EMAIL] 🔄 Attempting direct SMTP send to ${to}...`);

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: !config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      rejectUnauthorized: false,
      minVersion: 'TLSv1.2',
    },
    connectionTimeout: 20000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });

  try {
    const result = await transporter.sendMail({
      from: `"${config.fromName}" <${config.fromEmail}>`,
      to,
      subject,
      html,
    });

    await transporter.close();
    console.log(`[EMAIL] ✅ Sent via direct SMTP to ${to} (msgId: ${result.messageId})`);
    return true;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`[EMAIL] ❌ Direct SMTP failed: ${msg}`);
    try { await transporter.close(); } catch { /* ignore close errors */ }
    return false;
  }
}

/* ------------------------------------------------------------------ */
/*  Tier 3: File queue fallback                                        */
/* ------------------------------------------------------------------ */

function queueEmailFallback(toEmail: string, subject: string, htmlBody: string): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fsModule = require('fs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pathModule = require('path');
    const queueDir = pathModule.join(process.cwd(), 'email-queue', 'pending');
    if (!fsModule.existsSync(queueDir)) fsModule.mkdirSync(queueDir, { recursive: true });
    const fileName = `email-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
    const config = getSmtpConfig();
    fsModule.writeFileSync(pathModule.join(queueDir, fileName), JSON.stringify({
      host: config?.host || '',
      port: config?.port || 465,
      secure: config?.secure ?? true,
      user: config?.user || '',
      pass: config?.pass || '',
      fromEmail: config?.fromEmail || '',
      fromName: config?.fromName || 'NEXVO',
      to: toEmail,
      subject,
      html: htmlBody,
      queuedAt: new Date().toISOString(),
    }), 'utf8');
    console.log(`[EMAIL] 📋 Queued to file (fallback): ${toEmail}`);
    return true;
  } catch (error) {
    console.error('[EMAIL] Queue fallback error:', error);
    return false;
  }
}

/* ------------------------------------------------------------------ */
/*  Public API                                                         */
/* ------------------------------------------------------------------ */

/**
 * Send OTP email with 3-tier fallback:
 *   1. Micro-service (port 3031)
 *   2. Direct nodemailer SMTP
 *   3. File queue
 */
export async function sendOtpEmail(
  toEmail: string,
  otp: string,
  userName?: string,
  purpose?: 'registration' | 'forgot-password',
): Promise<boolean> {
  const config = getSmtpConfig();

  if (!config) {
    console.log(`[EMAIL - DEV] To: ${toEmail}, OTP: ${otp} (no SMTP config)`);
    return true; // In dev mode without SMTP, pretend success
  }

  const subject = purpose === 'forgot-password'
    ? 'Password Reset Code - NEXVO'
    : 'Email Verification Code - NEXVO';
  const html = buildOtpEmailHtml(otp, userName, purpose);

  // Tier 1: Try micro-service
  const microOk = await sendViaMicroService(config, toEmail, subject, html);
  if (microOk) return true;

  // Tier 2: Try direct nodemailer
  const directOk = await sendViaDirectSmtp(config, toEmail, subject, html);
  if (directOk) return true;

  // Tier 3: Queue to file
  return queueEmailFallback(toEmail, subject, html);
}

/**
 * Send general email with 3-tier fallback.
 */
export async function sendEmail(
  toEmail: string,
  subject: string,
  htmlBody: string,
): Promise<boolean> {
  const config = getSmtpConfig();

  if (!config) {
    console.log(`[EMAIL - DEV] To: ${toEmail}, Subject: ${subject} (no SMTP config)`);
    return true;
  }

  // Tier 1: Try micro-service
  const microOk = await sendViaMicroService(config, toEmail, subject, htmlBody);
  if (microOk) return true;

  // Tier 2: Try direct nodemailer
  const directOk = await sendViaDirectSmtp(config, toEmail, subject, htmlBody);
  if (directOk) return true;

  // Tier 3: Queue to file
  return queueEmailFallback(toEmail, subject, htmlBody);
}

/**
 * Check if SMTP is configured.
 */
export function isSmtpConfigured(): boolean {
  return !!getSmtpConfig();
}

/**
 * Verify SMTP connection.
 * Tries direct SMTP first, then falls back to micro-service.
 */
export async function verifySmtpConnection(): Promise<{ success: boolean; error?: string }> {
  const config = getSmtpConfig();
  if (!config) return { success: false, error: 'SMTP not configured' };

  // Try direct SMTP verification first (most reliable)
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: !config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      rejectUnauthorized: false,
      minVersion: 'TLSv1.2',
    },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  try {
    await transporter.verify();
    await transporter.close();
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    try { await transporter.close(); } catch { /* ignore */ }

    // Fall back to micro-service verification
    try {
      const result = await httpPost(3031, {
        host: config.host,
        port: config.port,
        secure: config.secure,
        user: config.user,
        pass: config.pass,
        mode: 'verify',
      });
      if (result.success) return { success: true };
      return { success: false, error: (result.error as string) || msg };
    } catch {
      return { success: false, error: `Direct SMTP failed: ${msg}; micro-service also unavailable` };
    }
  }
}
