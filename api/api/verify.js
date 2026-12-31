export async function GET(request) {
  const ref = new URL(request.url).searchParams.get('reference');
  if (!ref) return Response.json({ paid: false });
  try {
    const r = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`,
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, signal: AbortSignal.timeout(15000) });
    const j = await r.json();
    if (!r.ok) throw new Error(`Paystack ${r.status}: ${j.message}`);
    return Response.json({ paid: j.data?.status === 'success' });
  } catch (err) {
    console.error('Verify failed:', err.message, err.cause?.code || '');
    return Response.json({ error: true }, { status: 502 });
  }
}
