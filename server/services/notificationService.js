const Notification = require('../models/Notification');
const { emitToUser } = require('../config/socket');
const { sendEmail } = require('../config/mailer');

const createNotification = async ({
  recipientId,
  senderId = null,
  type = 'system',
  title,
  message,
  link = '',
  metadata = {},
  emailTo = null,
}) => {
  const notification = await Notification.create({
    recipient: recipientId,
    sender: senderId,
    type,
    title,
    message,
    link,
    metadata,
  });

  emitToUser(recipientId, 'notification:new', notification);

  if (emailTo) {
    await sendEmail({
      to: emailTo,
      subject: `SmartHire: ${title}`,
      text: `${message}${link ? `\n\nView details: ${process.env.CLIENT_URL || 'http://localhost:5173'}${link}` : ''}`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #4f46e5; margin: 0 0 12px;">SmartHire</h2>
          <h3 style="color: #0f172a; margin: 0 0 8px;">${title}</h3>
          <p style="color: #475569; line-height: 1.6;">${message}</p>
          ${
            link
              ? `<a href="${process.env.CLIENT_URL || 'http://localhost:5173'}${link}" style="display:inline-block;margin-top:16px;padding:10px 18px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Open in SmartHire</a>`
              : ''
          }
        </div>
      `,
    });
  }

  return notification;
};

module.exports = {
  createNotification,
};
