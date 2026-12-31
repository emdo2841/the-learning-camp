import crypto from 'node:crypto';
const hmac = (key, text) => crypto.createHmac('sha512', key.trim()).update(text).digest('hex');

// Newer header: Paystack-Signature: t=<time>,v1=<key id>:<hex>, signed with whsec_
function signedNew(header, raw, secret) {
  if (!header || !secret) return false;
  const parts = header.split(',').map(p => p.trim().split('='));
  const t = parts.find(p => p[0] === 't')?.[1];
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = hmac(secret, `${t}.${raw}`);
  return parts.some(([k, v]) => k === 'v1' && v?.split(':')[1] === expected);
}

export async function POST(request) {
  const raw = await request.text();
  const newer = request.headers.get('paystack-signature');
  const older = request.headers.get('x-paystack-signature');
  const { PAYSTACK_WEBHOOK_SECRET: whsec, PAYSTACK_SECRET_KEY: key } = process.env;
  const ok = signedNew(newer, raw, whsec) || (!!older && !!key && older === hmac(key, raw));
  if (!ok) {
    console.log('Bad signature.', { newHeader: !!newer, oldHeader: !!older, webhookSecretSet: !!whsec, secretKeySet: !!key });
    return new Response('Bad signature', { status: 401 });
  }
  const { event, data } = JSON.parse(raw);
  if (event !== 'charge.success' || data.metadata?.source !== 'karatu-site') return new Response('Ignored');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': data.reference },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: data.customer.email, subject: 'Thank you for your donation',
      text: `Dear ${data.metadata.donor_name},\n\nThank you. We received your donation of NGN ${(data.amount / 100).toLocaleString('en-NG')}.\nReference: ${data.reference}\n\nKaratu Initiative` })
  });
  console.log(r.ok ? 'Email sent for ' + data.reference : 'Resend error: ' + await r.text());
  // A failed status makes Paystack retry later
  return new Response(r.ok ? 'Sent' : 'Email failed', { status: r.ok ? 200 : 500 });
}
