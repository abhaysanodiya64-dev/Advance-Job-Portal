const nodemailer = require('nodemailer');

const isSmtpConfigured = Boolean(
  process.env.SMTP_HOST &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
);

let transporter = null;
let etherealPromise = null;

if (isSmtpConfigured) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  transporter.verify((err) => {
    if (err) {
      console.error('❌ SMTP connection failed:', err.message);
    } else {
      console.log(`✅ SMTP Mailer ready (${process.env.SMTP_USER})`);
    }
  });
}

const getEtherealTransporter = async () => {
  if (!etherealPromise) {
    etherealPromise = nodemailer.createTestAccount().then((testAccount) => {
      console.log(`📧 Ethereal test mailer initialized (${testAccount.user})`);
      return nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    });
  }
  return etherealPromise;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const from =
    process.env.EMAIL_FROM ||
    (process.env.SMTP_USER ? `SmartHire <${process.env.SMTP_USER}>` : 'SmartHire <noreply@smarthire.io>');

  if (!transporter) {
    try {
      const testTransporter = await getEtherealTransporter();
      const info = await testTransporter.sendMail({ from, to, subject, html, text });
      const previewUrl = nodemailer.getTestMessageUrl(info);
      console.log('📧 [Dev Ethereal Email Sent]');
      console.log(`   To: ${to}`);
      console.log(`   Subject: ${subject}`);
      if (previewUrl) console.log(`   Preview URL: ${previewUrl}`);
      return { ...info, previewUrl };
    } catch {
      console.log('📧 [Email Fallback - SMTP not configured]');
      console.log(`   To: ${to}`);
      console.log(`   Subject: ${subject}`);
      console.log(`   Body: ${text || html}`);
      return { mocked: true, to, subject };
    }
  }

  try {
    const info = await transporter.sendMail({ from, to, subject, html, text });
    console.log(`📧 Email sent to ${to} (${subject})`);
    return info;
  } catch (err) {
    console.error('❌ Email send failed:', err.message);
    return { error: err.message, to, subject };
  }
};

module.exports = {
  sendEmail,
  isSmtpConfigured,
};
