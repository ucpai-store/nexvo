/**
 * Email Queue Processor
 * Runs as a standalone process, watches for email request files in the queue directory.
 * Sends emails via SMTP and moves files to sent/ or failed/ directories.
 *
 * Usage: node email-queue-processor.js
 */

const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const QUEUE_DIR = path.join(process.cwd(), 'email-queue', 'pending');
const SENT_DIR = path.join(process.cwd(), 'email-queue', 'sent');
const FAILED_DIR = path.join(process.cwd(), 'email-queue', 'failed');

// Ensure directories exist
[QUEUE_DIR, SENT_DIR, FAILED_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

async function processEmail(filePath) {
  const fileName = path.basename(filePath);

  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    const transporter = nodemailer.createTransport({
      host: data.host,
      port: data.port || 465,
      secure: data.secure !== false,
      auth: { user: data.user, pass: data.pass },
      authMethod: 'LOGIN',
      tls: { rejectUnauthorized: false, minVersion: 'TLSv1.2' },
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    const result = await transporter.sendMail({
      from: `"${data.fromName || 'NEXVO'}" <${data.fromEmail || data.user}>`,
      to: data.to,
      subject: data.subject,
      html: data.html || '',
    });

    await transporter.close();

    // Move to sent
    const sentPath = path.join(SENT_DIR, fileName);
    try { fs.renameSync(filePath, sentPath); } catch {
      try { fs.copyFileSync(filePath, sentPath); fs.unlinkSync(filePath); } catch {}
    }

    console.log(`[OK] Email sent to: ${data.to}, MessageId: ${result.messageId}`);
  } catch (error) {
    console.error(`[FAIL] ${fileName}: ${error.message}`);

    // Move to failed
    const failedPath = path.join(FAILED_DIR, fileName);
    try { fs.renameSync(filePath, failedPath); } catch {
      try { fs.copyFileSync(filePath, failedPath); fs.unlinkSync(filePath); } catch {}
    }
  }
}

async function processQueue() {
  const files = fs.readdirSync(QUEUE_DIR).filter(f => f.endsWith('.json'));

  for (const file of files) {
    const filePath = path.join(QUEUE_DIR, file);
    await processEmail(filePath);
  }
}

// Watch for new files
console.log('[Email Queue Processor] Watching:', QUEUE_DIR);

// Process existing files first
processQueue().catch(console.error);

// Watch for changes
let processing = false;
fs.watch(QUEUE_DIR, (eventType, filename) => {
  if (filename && filename.endsWith('.json') && !processing) {
    processing = true;
    setTimeout(() => {
      processQueue().catch(console.error).finally(() => { processing = false; });
    }, 100);
  }
});

// Also poll every 5 seconds as a fallback
setInterval(() => {
  processQueue().catch(console.error);
}, 5000);
