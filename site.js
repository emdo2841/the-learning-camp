// Keep the current section visible in both the desktop and mobile navigation.
const currentPage = location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('header nav a[href]').forEach(link => {
  const targetPage = new URL(link.href, location.href).pathname.split('/').pop();
  if (targetPage !== currentPage) return;
  link.setAttribute('aria-current', 'page');
  link.classList.add('border', 'border-primary', 'rounded-md', 'px-3', 'text-primary');
});

document.getElementById('nav-btn')?.addEventListener('click', e => {
  const m = document.getElementById('nav-menu');
  e.currentTarget.setAttribute('aria-expanded', !m.classList.toggle('hidden'));
});
const give = document.getElementById('donate-form');
if (give) {
  const out = document.getElementById('donate-status');
  give.querySelectorAll('[data-amount]').forEach(b => b.onclick = () => give.amount.value = b.dataset.amount);
  give.onsubmit = async e => {
    e.preventDefault();
    out.textContent = 'Taking you to Paystack…';
    try {
      const r = await fetch('/api/donate', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(give))) });
      const data = await r.json();
      if (!data.url) throw new Error(data.error);
      location.href = data.url;
    } catch (err) { out.textContent = err.message || 'Payment could not start. Please try again.'; }
  };
}
const result = document.getElementById('payment-result');
if (result) {
  const unsure = 'We could not check your payment just now. Please do not pay again. Refresh this page or contact us.';
  fetch('/api/verify' + location.search, { signal: AbortSignal.timeout(20000) }).then(r => r.json()).then(d => {
    result.textContent = d.error ? unsure : d.paid ? 'Thank you. Your donation was received.' : 'This payment was not completed. Please contact us if you were charged.';
  }).catch(() => result.textContent = unsure);
}

// Newsletter signups are saved as Resend contacts
document.querySelectorAll('input[value="Newsletter signup"]').forEach(marker => {
  const form = marker.form;
  const status = form.appendChild(document.createElement('p'));
  status.setAttribute('role', 'status');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    status.textContent = 'Signing you up…';
    try {
      const r = await fetch('/api/subscribe', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const data = await r.json();
      if (!data.ok) throw new Error(data.error);
      status.textContent = 'Thank you. You are on the list.';
      form.reset();
    } catch (err) { status.textContent = err.message || 'We could not sign you up. Please try again.'; }
  });
});

// Contact and application forms deliver messages through the server-side Resend API.
document.querySelectorAll('form[data-resend-contact]').forEach(form => {
  const status = form.appendChild(document.createElement('p'));
  status.className = 'text-sm';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const trap = document.createElement('input');
  trap.type = 'text';
  trap.name = 'website';
  trap.tabIndex = -1;
  trap.autocomplete = 'off';
  trap.setAttribute('aria-hidden', 'true');
  trap.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;';
  form.appendChild(trap);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"], button:not([type])');
    if (button?.disabled) return;
    if (button) button.disabled = true;
    status.textContent = 'Sending your message…';
    status.classList.remove('text-red-600', 'text-green-700');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: form.dataset.subject,
          fields: Object.fromEntries(new FormData(form)),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'We could not send your message. Please try again.');
      status.textContent = 'Thank you. Your message has been sent.';
      status.classList.add('text-green-700');
      form.reset();
    } catch (error) {
      status.textContent = error.message || 'We could not send your message. Please try again.';
      status.classList.add('text-red-600');
    } finally {
      if (button) button.disabled = false;
    }
  });
});
