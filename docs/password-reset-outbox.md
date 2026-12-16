# Password reset outbox operations

Password reset requests are written to `PasswordResetOutbox` in the same short
database transaction as their hashed `AuthToken`. The request handler does not
send email or invalidate an existing reset token. A separate, continuously
running dispatcher polls the protected internal endpoint and waits for each
delivery attempt to finish. The endpoint processes one job synchronously; it
does not rely on Next.js background work continuing after a response.

## Required runtime configuration

Configure application and worker values only in the environment where they are
needed. Do not commit real secrets or put them in this document.

### A. HIA Next.js application environment

- `PASSWORD_RESET_OUTBOX_ENCRYPTION_KEY`: required by the application to encrypt
  and decrypt pending outbox payloads. Use exactly 64 hexadecimal characters
  (32 random bytes) for AES-256-GCM. The encrypted payload contains the reset
  token, complete reset URL, and rendered email/provider payload. Sender, URL,
  HTML and text are captured at enqueue so configuration changes do not alter
  retries. The payload is cleared after activation or terminal failure. Keep
  the key stable and backed up; changing it while jobs are pending makes their
  payloads unreadable. **Do not put this key in the worker environment.**
- `PASSWORD_RESET_DISPATCHER_SECRET`: a high-entropy secret of at least 32
  bytes shared with the separate worker. This is the canonical runtime name
  read by the Next.js dispatcher route.
- Existing email-provider configuration: `EMAIL_PROVIDER` and the credentials
  for the selected provider (Gmail uses `GMAIL_USER` and `GMAIL_APP_PASSWORD`;
  Resend uses `EMAIL_API_KEY` and `EMAIL_FROM`). These remain application-only.
- Existing `NEXT_PUBLIC_SITE_URL`: the public HIA origin used when creating a
  reset link. The resulting URL and rendered email are encrypted and retained
  with the job, so later changes do not alter its retries.
- `PASSWORD_RESET_TTL_MINUTES`: optional; omit it or set it to `30`. The
  application rejects other values so reset links always use a 30-minute
  lifetime.

### B. Separate password-reset worker environment

- `PASSWORD_RESET_DISPATCHER_URL`: the HIA application's internal dispatcher
  endpoint base URL. This is the canonical runtime name read by the worker.
- `PASSWORD_RESET_DISPATCHER_SECRET`: the same secret configured in the
  application; this is the canonical runtime name read by the worker.
- `PASSWORD_RESET_WORKER_POLL_MS`: optional polling interval from 1,000 to
  60,000 milliseconds; defaults to 5,000.

The worker only calls the authenticated HIA dispatcher endpoint. It does not
need `DATABASE_URL`, `DIRECT_URL`, or `PASSWORD_RESET_OUTBOX_ENCRYPTION_KEY`; it
does not connect to PostgreSQL or decrypt outbox payloads.

Example deployment configuration with placeholders only:

```dotenv
# HIA Next.js application runtime
PASSWORD_RESET_OUTBOX_ENCRYPTION_KEY=<64-hex-character-key>
PASSWORD_RESET_DISPATCHER_SECRET=<same-high-entropy-secret>
EMAIL_PROVIDER=<gmail-or-resend>
NEXT_PUBLIC_SITE_URL=<https://hia.example>
PASSWORD_RESET_TTL_MINUTES=30
# Also configure the selected provider's existing credentials in the app.

# Separate worker runtime
PASSWORD_RESET_DISPATCHER_URL=<https://hia.example>
PASSWORD_RESET_DISPATCHER_SECRET=<same-high-entropy-secret>
PASSWORD_RESET_WORKER_POLL_MS=5000
```

Start the independent dispatcher with:

```sh
npm run worker:password-reset-outbox
```

Run it as a supervised persistent process alongside the application. Restart
it automatically after host restarts and monitor its process health. Do not
start it as a fire-and-forget task from a Next.js request. A worker crash leaves
the durable row for retry after its lease expires.

Each claim receives a random lease token. Acceptance, retry scheduling and
activation require the same unexpired lease token, so a worker that resumes
after another worker reclaimed the job cannot change its state. Successfully
using a reset link supersedes other reset jobs in the same password transaction.
The dispatcher also retires used-token jobs it finds during cleanup.

## Delivery semantics

Only provider-accepted and atomically activated tokens are valid. Requests are
sequenced per user. A newer request prevents an older pending job from being
claimed and prevents an older in-flight job from activating afterward. Delivery
and activation use separate short database transactions; no transaction is
held while contacting an email provider.

Retries reuse the same encrypted email payload and idempotency key. Provider
acceptance is persisted before activation; if activation fails, the worker
retries activation without sending another email. If a process crashes before
that acceptance marker commits, it retries the same token. Providers without
idempotency support may send duplicate messages, but those messages contain
the same reset link. An uncertain provider response leaves the previously
active link untouched until acceptance and activation commit. Provider
acceptance does not guarantee inbox delivery.

The schema migration is local only. Apply it to a verified non-production
database only after explicit approval and a migration review.
