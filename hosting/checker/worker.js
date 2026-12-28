/* Lore Plus checker (Cloudflare Worker).
   bundle1 to bundle3 are bundles; assets/lore-plus.js says which websites each one unlocks.
   One question in, one answer out: "is the plan behind this Stripe receipt code still paid?"
   It does not have a database, does not write logs, and never returns a name, email or card detail.

   GET /check?s=cs_live_...  ->  { "active": true, "app": "bonelore", "until": 1799999999999 }

   Needs one secret, STRIPE_KEY: a RESTRICTED Stripe key with read access to Checkout Sessions, Subscriptions
   and Charges/PaymentIntents only. It can't move money. Paste it in Cloudflare, never in a chat or a file. */
const APPS = ['bonelore', 'bloomlore', 'butterlore', 'brunchlore', 'bricolore', 'bowerlore', 'bodylore', 'bironylore', 'beatlore', 'bundle1', 'bundle2', 'bundle3'];
const DAY = 864e5;
const ORIGINS = ['https://brunchlore.com', 'https://www.brunchlore.com'];

function verdict(session, now) {
  const no = { active: false };
  if (!session || session.status !== 'complete') return no;
  const meta = session.metadata || {};
  const app = APPS.includes(meta.app) ? meta.app : '';
  if (!app) return no;
  if (session.mode === 'subscription') {
    const sub = session.subscription;
    if (!sub || typeof sub !== 'object') return no;
    const item = sub.items && sub.items.data && sub.items.data[0];
    const end = 1000 * (sub.current_period_end || (item && item.current_period_end) || 0);
    // Two spare days let a renewal go through, or a card that failed be fixed.
    if (sub.status === 'active' || sub.status === 'trialing') return { active: true, app, until: sub.cancel_at_period_end ? end : end + 2 * DAY };
    if (sub.status === 'past_due') return { active: true, app, until: now + 2 * DAY };
    return no;
  }
  if (session.mode === 'payment' && session.payment_status === 'paid') {
    const pi = session.payment_intent, charge = pi && typeof pi === 'object' ? pi.latest_charge : null;
    if (charge && typeof charge === 'object' && (charge.refunded || charge.disputed)) return no;
    return { active: true, app, until: now + 400 * DAY }; // lifetime: checked again daily, and good offline for over a year
  }
  return no;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Vary': 'Origin', 'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0] };
    const answer = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers });
    if (request.method !== 'GET') return answer({ error: 'GET only' }, 405);
    const url = new URL(request.url), code = url.searchParams.get('s') || '';
    if (url.pathname !== '/check') return answer({ error: 'not found' }, 404);
    if (!/^cs_(live|test)_[A-Za-z0-9]{10,250}$/.test(code)) return answer({ active: false });
    const q = new URLSearchParams(); q.append('expand[]', 'subscription'); q.append('expand[]', 'payment_intent.latest_charge');
    let r;
    try { r = await fetch('https://api.stripe.com/v1/checkout/sessions/' + code + '?' + q, { headers: { Authorization: 'Bearer ' + env.STRIPE_KEY } }); } catch (e) { return answer({ error: 'stripe' }, 502); }
    if (r.status === 404) return answer({ active: false });
    if (!r.ok) return answer({ error: 'stripe' }, 502); // a problem on our side must never look like "not paid"
    return answer(verdict(await r.json(), Date.now()));
  }
};
