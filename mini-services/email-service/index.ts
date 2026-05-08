/**
 * NEXVO Email Service - Mini Service
 * Runs on port 3031
 * Handles SMTP email sending in a separate process to avoid Next.js crashes.
 */

import nodemailer from 'nodemailer';

const PORT = 3031;

interface EmailPayload {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
  fromName: string;
  to: string;
  subject: string;
  html: string;
}

interface VerifyPayload {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  mode: 'verify';
}

async function sendEmail(payload: EmailPayload): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const transporter = nodemailer.createTransport({
    host: payload.host,
    port: payload.port || 587,
    secure: payload.secure === true,
    requireTLS: payload.secure !== true,
    auth: {
      user: payload.user,
      pass: payload.pass,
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
    const result = await transporter.sendMail({
      from: `"${payload.fromName || 'NEXVO'}" <${payload.fromEmail || payload.user}>`,
      to: payload.to,
      subject: payload.subject,
      html: payload.html || '',
    });

    await transporter.close();
    return { success: true, messageId: result.messageId };
  } catch (error: any) {
    try { await transporter.close(); } catch {}
    return { success: false, error: error.message || String(error) };
  }
}

async function verifyConnection(payload: VerifyPayload): Promise<{ success: boolean; error?: string }> {
  const transporter = nodemailer.createTransport({
    host: payload.host,
    port: payload.port || 587,
    secure: payload.secure === true,
    requireTLS: payload.secure !== true,
    auth: {
      user: payload.user,
      pass: payload.pass,
    },
    tls: {
      rejectUnauthorized: false,
      minVersion: 'TLSv1.2',
    },
    connectionTimeout: 10000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  try {
    await transporter.verify();
    await transporter.close();
    return { success: true };
  } catch (error: any) {
    try { await transporter.close(); } catch {}
    return { success: false, error: error.message || String(error) };
  }
}

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });
    }

    try {
      const body = await req.json();

      // Verify mode
      if (body.mode === 'verify') {
        const result = await verifyConnection(body as VerifyPayload);
        return Response.json(result, { headers: corsHeaders });
      }

      // Send mode
      const result = await sendEmail(body as EmailPayload);
      return Response.json(result, { headers: corsHeaders });
    } catch (error: any) {
      console.error('[Email Service] Error:', error.message);
      return Response.json(
        { success: false, error: error.message || 'Internal error' },
        { status: 500, headers: corsHeaders }
      );
    }
  },
});

console.log(`[Email Service] Running on port ${PORT}`);
