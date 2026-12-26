// Tiny stand-in for api.paystack.co so the billing flow can be tested offline.
import http from 'node:http';

const txns = new Map();
const calls = [];
const json = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };

http.createServer((req, res) => {
  let raw = '';
  req.on('data', (d) => (raw += d));
  req.on('end', () => {
    const url = new URL(req.url, 'http://x');
    const body = raw ? JSON.parse(raw) : {};
    calls.push({ method: req.method, path: url.pathname, body });
    if (url.pathname === '/__calls') return json(res, 200, calls);
    if (url.pathname === '/__seed' && req.method === 'POST') { txns.set(body.reference, body.data); return json(res, 200, { ok: true }); }
    if (url.pathname === '/transaction/initialize') {
      const reference = 'ref_' + Math.random().toString(36).slice(2, 12);
      txns.set(reference, { status: 'success', reference, amount: body.amount, currency: 'NGN', paid_at: new Date().toISOString(), metadata: body.metadata, customer: { customer_code: 'CUS_' + reference } });
      return json(res, 200, { status: true, message: 'ok', data: { authorization_url: 'https://checkout.paystack.test/' + reference, access_code: 'x', reference } });
    }
    if (url.pathname.startsWith('/transaction/verify/')) {
      const t = txns.get(decodeURIComponent(url.pathname.split('/').pop()));
      return t ? json(res, 200, { status: true, message: 'ok', data: t }) : json(res, 404, { status: false, message: 'Transaction reference not found' });
    }
    if (url.pathname.endsWith('/manage/link')) return json(res, 200, { status: true, message: 'ok', data: { link: 'https://paystack.test/manage/abc' } });
    if (url.pathname === '/subscription/disable') return json(res, 200, { status: true, message: 'Subscription disabled successfully', data: {} });
    json(res, 404, { status: false, message: 'not found' });
  });
}).listen(9999, '127.0.0.1');
