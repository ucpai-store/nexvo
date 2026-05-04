// Email configuration - will be set via environment variables
interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
  fromName: string;
}

// Default config from environment (for future SMTP integration)
const emailConfig: EmailConfig = {
  host: process.env.SMTP_HOST || '',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  user: process.env.SMTP_USER || '',
  pass: process.env.SMTP_PASS || '',
  fromEmail: process.env.SMTP_FROM_EMAIL || 'adminnexvo@nexvo.id',
  fromName: process.env.SMTP_FROM_NAME || 'NEXVO',
};

/**
 * Generate a 6-digit OTP code
 */
export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Send OTP email to user.
 * In production, this would use nodemailer with SMTP config.
 * For development, logs the OTP to console.
 */
export async function sendOtpEmail(toEmail: string, otp: string, userName?: string): Promise<boolean> {
  try {
    // Check if SMTP is configured for production use
    if (emailConfig.host && emailConfig.user && emailConfig.pass) {
      // TODO: Implement nodemailer sending when SMTP is configured
      // Example:
      // const transporter = nodemailer.createTransport({
      //   host: emailConfig.host,
      //   port: emailConfig.port,
      //   secure: emailConfig.secure,
      //   auth: { user: emailConfig.user, pass: emailConfig.pass },
      // });
      // await transporter.sendMail({
      //   from: `"${emailConfig.fromName}" <${emailConfig.fromEmail}>`,
      //   to: toEmail,
      //   subject: 'Kode Verifikasi Email - NEXVO',
      //   html: `...`,
      // });
      console.log(`[EMAIL OTP - SMTP CONFIGURED BUT NOT YET IMPLEMENTED] To: ${toEmail}, OTP: ${otp}`);
      return true;
    }

    // Development mode: log to console
    console.log(`[EMAIL OTP] To: ${toEmail}, OTP: ${otp}, From: ${emailConfig.fromEmail}${userName ? `, User: ${userName}` : ''}`);
    console.log(`[EMAIL OTP] Subject: Kode Verifikasi Email - NEXVO`);
    console.log(`[EMAIL OTP] Body: Kode verifikasi Anda adalah ${otp}. Berlaku selama 5 menit.`);
    return true;
  } catch (error) {
    console.error('Failed to send OTP email:', error);
    return false;
  }
}

/**
 * Send a general email (for future use - notifications, etc.)
 * Placeholder for when SMTP is fully configured.
 */
export async function sendEmail(
  toEmail: string,
  subject: string,
  htmlBody: string
): Promise<boolean> {
  try {
    if (emailConfig.host && emailConfig.user && emailConfig.pass) {
      // TODO: Implement with nodemailer
      console.log(`[EMAIL - SMTP] To: ${toEmail}, Subject: ${subject}`);
      return true;
    }

    console.log(`[EMAIL - DEV] To: ${toEmail}, Subject: ${subject}`);
    return true;
  } catch (error) {
    console.error('Failed to send email:', error);
    return false;
  }
}
