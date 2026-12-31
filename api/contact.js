const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const inbox = process.env.CONTACT_TO_EMAIL || 'innocent@karatulearning.org';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const fields = body.fields && typeof body.fields === 'object' ? body.fields : {};

  // Quietly discard automated submissions caught by the hidden form field.
  if (String(fields.website || '').trim()) return Response.json({ ok: true });

  const values = Object.entries(fields)
    .filter(([key]) => !key.startsWith('_') && key !== 'website')
    .map(([key, value]) => [String(key).slice(0, 80), String(value ?? '').trim().slice(0, 5000)]);
  const field = name => values.find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1] || '';
  const name = field('name') || [field('first name'), field('last name')].filter(Boolean).join(' ');
  const email = field('email');
  const message = field('message');
  const subject = String(body.subject || 'Website contact message').replace(/[\r\n]+/g, ' ').trim().slice(0, 100);

  if (!name || name.length > 160 || !validEmail.test(email) || !message || message.length > 5000) {
    return Response.json({ error: 'Please check your name, email, and message, then try again.' }, { status: 400 });
  }
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.error('Contact email settings are missing.');
    return Response.json({ error: 'We could not send your message right now. Please try again later.' }, { status: 503 });
  }

  const details = values
    .filter(([key]) => !['name', 'first name', 'last name', 'email', 'message'].includes(key.toLowerCase()))
    .map(([key, value]) => `${key}: ${value}`);
  const text = [
    `Name: ${name}`,
    `Email: ${email}`,
    ...details,
    '',
    'Message:',
    message,
  ].join('\n');

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [inbox],
        reply_to: email,
        subject,
        text,
      }),
    });
    if (!response.ok) {
      console.error('Resend contact email failed:', await response.text());
      return Response.json({ error: 'We could not send your message right now. Please try again later.' }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Contact email request failed:', error.message);
    return Response.json({ error: 'We could not send your message right now. Please try again later.' }, { status: 502 });
  }
}
