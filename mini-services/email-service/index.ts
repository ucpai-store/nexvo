/**
 * NEXVO Email Service - Mini Service
 * Runs on port 3031
 * Handles SMTP email sending in a separate process to avoid Next.js crashes.
 *
 * Robustness features:
 *  - Process-level uncaught exception / unhandled rejection handlers
 *  - Health check endpoint (GET /)
 *  - Graceful shutdown
 *  - Per-request error isolation (one bad email doesn't crash the server)
 *  - Transport is created per-request and always closed
 */

import nodemailer from 'nodemailer';

const PORT = 3031;

/* ------------------------------------------------------------------ */
/*  Process-level error guards                                         */
/* ------------------------------------------------------------------ */

process.on('uncaughtException', (err) => {
  console.error('[Email Service] 💥 Uncaught exception:', err.message);
  // Don't crash – log and continue
});

process.on('unhandledRejection', (reason) => {
  console.error('[Email Service] 💥 Unhandled rejection:', reason);
  // Don't crash – log and continue
});

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  Email sending                                                      */
/* ------------------------------------------------------------------ */

async function sendEmail(payload: EmailPayload): Promise<{ success: boolean; messageId?: string; error?: string }> {
  let transporter: nodemailer.Transporter | null = null;

  try {
    transporter = nodemailer.createTransport({
      host: payload.host,
      port: payload.port || 465,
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
      connectionTimeout: 20000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });

    const result = await transporter.sendMail({
      from: `"${payload.fromName || 'NEXVO'}" <${payload.fromEmail || payload.user}>`,
      to: payload.to,
      subject: payload.subject,
      html: payload.html || '',
    });

    return { success: true, messageId: result.messageId };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  } finally {
    if (transporter) {
      try { await transporter.close(); } catch { /* ignore */ }
    }
  }
}

/* ------------------------------------------------------------------ */
/*  SMTP verification                                                  */
/* ------------------------------------------------------------------ */

async function verifyConnection(payload: VerifyPayload): Promise<{ success: boolean; error?: string }> {
  let transporter: nodemailer.Transporter | null = null;

  try {
    transporter = nodemailer.createTransport({
      host: payload.host,
      port: payload.port || 465,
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

    await transporter.verify();
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  } finally {
    if (transporter) {
      try { await transporter.close(); } catch { /* ignore */ }
    }
  }
}

/* ------------------------------------------------------------------ */
/*  HTTP server                                                        */
/* ------------------------------------------------------------------ */

const server = Bun.serve({
  port: PORT,

  async fetch(req) {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Health check
    if (req.method === 'GET') {
      return Response.json(
        { status: 'ok', service: 'nexvo-email-service', port: PORT, uptime: process.uptime() },
        { headers: corsHeaders },
      );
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
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[Email Service] Request error:', msg);
      return Response.json(
        { success: false, error: msg || 'Internal error' },
        { status: 500, headers: corsHeaders },
      );
    }
  },
});

/* ------------------------------------------------------------------ */
/*  Graceful shutdown                                                  */
/* ------------------------------------------------------------------ */

function shutdown(signal: string) {
  console.log(`[Email Service] Received ${signal}, shutting down...`);
  server.stop(true);
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

console.log(`[Email Service] ✅ Running on port ${PORT}`);
