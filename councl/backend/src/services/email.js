const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT),
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

async function sendVerificationEmail(email, token) {
  const link = `${process.env.CLIENT_URL}/auth/verify?token=${token}`;
  await transporter.sendMail({
    from: process.env.FROM_EMAIL,
    to: email,
    subject: 'Verify your Councl account',
    html: `
      <h2>Welcome to Councl</h2>
      <p>Click the link below to verify your email and get started.</p>
      <a href="${link}" style="background:#8B5CF6;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;">Verify Email</a>
      <p>This link expires in 1 hour.</p>
    `,
  });
}

async function sendCouncilInviteEmail(email, inviterUser, token) {
  const link = `${process.env.CLIENT_URL}/council/accept/${token}`;
  await transporter.sendMail({
    from: process.env.FROM_EMAIL,
    to: email,
    subject: `You've been invited to join a council on Councl`,
    html: `
      <h2>You have a council invitation</h2>
      <p>Someone has invited you to be a matchmaker on their Councl council. Help them find their perfect match!</p>
      <a href="${link}" style="background:#8B5CF6;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;">Accept Invitation</a>
    `,
  });
}

module.exports = { sendVerificationEmail, sendCouncilInviteEmail };
