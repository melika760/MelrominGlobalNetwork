import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

// Use a local, previously built candidate; never send this test to production.
const port = 3949;
const url = `http://127.0.0.1:${port}/api/create-payment-intent`;
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' };
delete env.STRIPE_SECRET_KEY;
delete env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], { env });
let output = '';
server.stdout.on('data', (data) => { output += data; });
server.stderr.on('data', (data) => { output += data; });
try {
  for (let i = 0; i < 100 && !output.includes('Ready') && server.exitCode === null; i++) await delay(100);
  assert.match(output, /Ready/, 'local candidate must start');
  const response = await fetch(url, { method: 'POST', body: '{}' });
  assert.equal(response.status, 503);
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.deepEqual(await response.json(), { error: 'Payments are temporarily unavailable.' });
  console.log('PASS: local payment endpoint disabled without Stripe credentials.');
} finally {
  server.kill('SIGTERM');
}
