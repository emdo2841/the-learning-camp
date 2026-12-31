const api = (path, options = {}) => fetch('https://api.resend.com' + path, {
  ...options, signal: AbortSignal.timeout(10000),
  headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }
});

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: 'Enter a valid email address.' }, { status: 400 });
  const fail = () => Response.json({ error: 'We could not sign you up. Please try again.' }, { status: 502 });
  try {
    const r = await api('/contacts', { method: 'POST', body: JSON.stringify({ email, first_name: String(body.first_name || '').slice(0, 80), unsubscribed: false }) });
    if (!r.ok) {
      const why = await r.text();
      // Someone who signs up twice is already saved
      if (!(await api(`/contacts/${encodeURIComponent(email)}`)).ok) { console.log('Resend error:', why); return fail(); }
    }
    const segment = process.env.RESEND_SEGMENT_ID;
    if (segment) {
      const s = await api(`/contacts/${encodeURIComponent(email)}/segments/${segment}`, { method: 'POST' });
      if (!s.ok) console.log('Segment error:', await s.text());
    }
    console.log('Newsletter contact saved:', email);
    return Response.json({ ok: true });
  } catch (err) {
    console.log('Subscribe failed:', err.message);
    return fail();
  }
}
