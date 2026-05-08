/**
 * Standalone email sender script.
 * Reads email config + message from a temp file (passed as command line arg), sends via SMTP.
 * Or reads from stdin if no arg provided.
 *
 * Usage: node send-email.js [path-to-json-file]
 *        echo '<json>' | node send-email.js
 */

const nodemailer = require('nodemailer');
const fs = require('fs');

async function main() {
  let inputData = '';

  // Read from file if argument provided, otherwise stdin
  if (process.argv[2]) {
    try {
      inputData = fs.readFileSync(process.argv[2], 'utf8');
    } catch (err) {
      console.error('Failed to read input file:', err.message);
      process.exit(1);
    }
    await processEmail(inputData);
  } else {
    // Read from stdin
    let stdinData = '';
    process.stdin.on('data', (chunk) => { stdinData += chunk.toString(); });
    process.stdin.on('end', async () => { await processEmail(stdinData); });
  }
}

async function processEmail(inputData) {
  try {
    const config = JSON.parse(inputData);

    if (!config.host || !config.user || !config.pass) {
      console.error('Missing SMTP configuration');
      process.exit(1);
    }

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port || 465,
      secure: config.secure !== false,
      auth: {
        user: config.user,
        pass: config.pass,
      },
      authMethod: 'LOGIN',
      tls: {
        rejectUnauthorized: false,
        minVersion: 'TLSv1.2',
      },
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    // Verify mode
    if (config.mode === 'verify') {
      await transporter.verify();
      console.log('SMTP connection verified successfully');
      await transporter.close();
      process.exit(0);
      return;
    }

    // Send mode
    if (!config.to || !config.subject) {
      console.error('Missing recipient or subject');
      process.exit(1);
    }

    const result = await transporter.sendMail({
      from: `"${config.fromName || 'NEXVO'}" <${config.fromEmail || config.user}>`,
      to: config.to,
      subject: config.subject,
      html: config.html || '',
    });

    console.log(`Email sent to: ${config.to}, MessageId: ${result.messageId}`);
    await transporter.close();
    process.exit(0);
  } catch (error) {
    console.error(`Email error: ${error.message || error}`);
    process.exit(1);
  }
}

// Timeout after 30 seconds
setTimeout(() => {
  console.error('Email sending timeout');
  process.exit(1);
}, 30000);

main().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
