export async function POST(request) {
  const { email, donor, amount } = await request.json().catch(() => ({}));
  if (!email || !donor || !(Number(amount) >= 100)) return Response.json({ error: 'Enter your name, email and at least ₦100.' }, { status: 400 });
  const r = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, amount: Math.round(amount * 100), currency: 'NGN',
      callback_url: `${process.env.SITE_URL}/thank-you.html`,
      metadata: { donor_name: String(donor).slice(0, 80), source: 'karatu-site' } })
  });
  const j = await r.json();
  return j.status ? Response.json({ url: j.data.authorization_url })
    : Response.json({ error: 'Payment could not start. Please try again.' }, { status: 502 });
}
