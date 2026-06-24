const twilio = require('twilio');

// In-memory store for dev; use Redis in production
const codeStore = new Map();

function getClient() {
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendVerificationSMS(phone) {
  const code = generateCode();
  codeStore.set(phone, { code, expires: Date.now() + 10 * 60 * 1000 });

  if (process.env.NODE_ENV === 'development') {
    console.log(`[DEV] SMS code for ${phone}: ${code}`);
    return;
  }

  const client = getClient();
  await client.messages.create({
    body: `Your Councl verification code is: ${code}`,
    from: process.env.TWILIO_PHONE_NUMBER,
    to: phone,
  });
}

async function verifySMSCode(phone, code) {
  const entry = codeStore.get(phone);
  if (!entry) return false;
  if (Date.now() > entry.expires) { codeStore.delete(phone); return false; }
  if (entry.code !== code) return false;
  codeStore.delete(phone);
  return true;
}

module.exports = { sendVerificationSMS, verifySMSCode };
