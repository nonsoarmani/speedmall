// Starts a mock Paystack and a local Cloudflare runtime on a fresh database, runs the API tests, then cleans up.
import { spawn, execSync } from 'node:child_process';
import { mkdirSync, existsSync, rmSync, writeFileSync } from 'node:fs';

const STATE = '.wrangler/test-state';
if (!existsSync('dist/index.html')) { mkdirSync('dist', { recursive: true }); writeFileSync('dist/index.html', '<html></html>'); }
rmSync(STATE, { recursive: true, force: true });
execSync(`npx wrangler d1 migrations apply speedmall --local --persist-to ${STATE}`, { stdio: 'ignore' });

const children = [];
const start = (cmd, args) => { const c = spawn(cmd, args, { stdio: 'ignore' }); children.push(c); return c; };
const stop = () => children.forEach((c) => c.kill('SIGTERM'));
process.on('exit', stop);

start('node', ['tests/mock-paystack.mjs']);
start('npx', ['wrangler', 'pages', 'dev', 'dist', '--port', '8788', '--persist-to', STATE,
  '--binding', 'PAYSTACK_SECRET_KEY=sk_test_localsecret', '--binding', 'PAYSTACK_PLAN_CODE=PLN_testplan',
  '--binding', 'PAYSTACK_API_BASE=http://127.0.0.1:9999']);

let ready = false;
for (let i = 0; i < 90 && !ready; i++) {
  try { ready = (await fetch('http://localhost:8788/api/me')).ok; } catch { /* not up yet */ }
  if (!ready) await new Promise((r) => setTimeout(r, 1000));
}
if (!ready) { console.error('Local server did not start'); stop(); process.exit(2); }

const test = spawn('node', ['tests/api.integration.mjs'], { stdio: 'inherit', env: { ...process.env, STATE_DIR: STATE } });
test.on('exit', (code) => { stop(); process.exit(code ?? 1); });
