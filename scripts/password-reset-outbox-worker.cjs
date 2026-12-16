const DISPATCH_PATH = '/api/internal/password-reset-outbox';
const pollIntervalMs = Math.min(60_000, Math.max(1_000, Number(process.env.PASSWORD_RESET_WORKER_POLL_MS) || 5_000));
const endpoint = process.env.PASSWORD_RESET_DISPATCHER_URL;
const secret = process.env.PASSWORD_RESET_DISPATCHER_SECRET;

if (!endpoint || !secret || Buffer.byteLength(secret) < 32) {
  console.error('Set PASSWORD_RESET_DISPATCHER_URL and a 32-byte PASSWORD_RESET_DISPATCHER_SECRET in the worker environment.');
  process.exit(1);
}

const baseUrl = endpoint.replace(/\/+$/, '');
let parsedEndpoint;
try {
  parsedEndpoint = new URL(baseUrl);
} catch {
  console.error('PASSWORD_RESET_DISPATCHER_URL must be a valid HTTPS URL.');
  process.exit(1);
}
if (
  parsedEndpoint.username || parsedEndpoint.password ||
  (parsedEndpoint.protocol !== 'https:' && !['localhost', '127.0.0.1', '::1'].includes(parsedEndpoint.hostname))
) {
  console.error('PASSWORD_RESET_DISPATCHER_URL must use HTTPS and must not contain URL credentials.');
  process.exit(1);
}
let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => { stopping = true; });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  console.info('Password reset outbox dispatcher started.');
  while (!stopping) {
    try {
      const response = await fetch(`${baseUrl}${DISPATCH_PATH}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${secret}` },
        signal: AbortSignal.timeout(70_000),
      });
      if (!response.ok) {
        console.error(`Outbox dispatcher returned HTTP ${response.status}.`);
        await sleep(pollIntervalMs);
        continue;
      }
      const result = await response.json();
      if (!result.processed) await sleep(pollIntervalMs);
    } catch (error) {
      const code = error && typeof error === 'object' && 'name' in error && error.name === 'TimeoutError'
        ? 'REQUEST_TIMEOUT'
        : 'DISPATCHER_UNREACHABLE';
      console.error(`Outbox dispatcher request failed: ${code}.`);
      await sleep(pollIntervalMs);
    }
  }
  console.info('Password reset outbox dispatcher stopped.');
}

run().catch((error) => {
  const code = error && typeof error === 'object' && 'name' in error ? error.name : 'UnknownError';
  console.error(`Password reset outbox dispatcher stopped: ${code}.`);
  process.exitCode = 1;
});
