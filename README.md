To install dependencies:
```sh
bun install
```

To run:
```sh
bun run dev
```

open http://localhost:3000

## Exam service checkout

Copy `.env.example` to `.env` and configure Better Auth and MongoDB. Use a
MongoDB replica set for Prisma and Better Auth. Run `bun run prisma generate`
to generate the client, then inspect and apply `bun run prisma db push` against
the intended database to create the commerce collections and indexes. Start
the API with `bun run dev` and the Gmail worker separately with
`bun run worker:invite-email`.

Set the chosen account's `role` to `admin` in Atlas Data Explorer on the
Better Auth `user` collection, then sign in and visit `/admin/services`.
Accounts without a role have customer access. For deployments using the previous
`COMMERCE_ADMIN_IDS` setting, assign the role to those accounts before switching
to this version. Start with a Paystack test secret in `PAYSTACK_SECRET_KEY`.
Set `COMMERCE_API_ORIGIN` to the externally reachable HTTPS API origin and
configure Paystack to deliver events to `/api/paystack/webhook` on that
origin. Set `PAYSTACK_WEBHOOK_SECRET` when using Paystack's timestamped
signature. The API validates the legacy signature with the Paystack secret
key when a dedicated signing secret is absent. Set `COMMERCE_RETURN_URL`
when the frontend confirmation page is available.

For Gmail, supply the mail account and Gmail OAuth2 credentials through the
`GMAIL_*` variables. The refresh token must authorize SMTP for the sender.
The invite email is sent in the same request that confirms the payment
(Paystack webhook, payment return, or status check), so no worker is needed on
Vercel. Failed sends are retried with backoff on later confirmations and by the
daily Vercel cron job (`/api/cron/invite-emails`, authorized with
`CRON_SECRET`). On an always-on host the worker can also drain the queue.
Sends are attempted up to five times. Terminal failures appear as
`emailStatus: "failed"` on the order record. Paid invites remain available
through the API during email outages.

### API workflow

Open `/scalar` for interactive documentation or `/openapi` for the schema.
The requests below use the session cookie from Better Auth. Use the actual
cookie name and value returned by sign-in, and keep it out of shell history.

1. Read `GET /api/services` for subject IDs, constraints, and pricing. A service
   with `pricing: null` is unavailable until an admin configures it.
2. As an admin, send `PATCH /api/admin/services/neco` with a JSON body such as
   `{"perSubjectKobo":150000,"bundleKobo":650000,"inviteUrl":"https://chat.whatsapp.com/example"}`.
   Use the client's actual invite and configured prices. Midnight Papers uses
   `bundleKobo: null`. JAMB offers a single four-subject package. Set
   `inviteUrl` on `PATCH /api/admin/services/jamb` to activate it at the
   default ₦45,000. Use `bundleKobo` to change the package price, and omit
   `perSubjectKobo` for JAMB. Later PATCH requests can change individual fields.
3. As a signed-in customer, send `POST /api/orders/checkout` with:

   ```json
   {
     "serviceId": "neco",
     "subjectIds": ["english-language", "economics"],
     "plan": "selected",
     "displayedAmountKobo": 300000,
     "checkoutKey": "5c54a138-824e-4641-9094-5a360b6f88a4"
   }
   ```

   Open the returned `paymentUrl`. Reuse the checkout key and original body
   after a retryable error or a 202. When a 409 includes updated `options`,
   show the changed pricing and submit the accepted selection with a fresh
   checkout key. For a failed or abandoned order, or an order with
   `status: "initialization_failed"`, create a new attempt with a fresh key.
   The last status means Paystack created the transaction but the server lost
   its checkout URL before it could be sent to the customer.
4. The Paystack callback verifies the transaction. The signed webhook can
   verify it even when the browser never returns. Once verified, fetch
   `GET /api/orders/:id` for the invite. List orders with `GET /api/orders`
   (optional `limit` and `offset`) and explicitly recheck a purchase with
   `POST /api/orders/:id/verify`.

Run `bun run check`, `bun test`, and a Paystack test-mode purchase with a
controlled Gmail recipient before using live credentials.

## Web frontend

The same Bun process serves the Hono JSX site at `/` and the commerce JSON
API at `/api`. Visit `/services` to choose subjects and `/orders` to view
payments and invites. The checkout draft is held in a path-scoped,
HTTP-only signed cookie for 30 minutes, so set `BETTER_AUTH_SECRET` before
starting. Set `BETTER_AUTH_URL` to the browser-facing origin. Browser form
POSTs must originate from that origin.

Leave `COMMERCE_RETURN_URL` empty to use the same-origin order detail page
for browser callbacks. JSON clients can still request the payment status.
For Google sign-in, register `/api/auth/callback/google` on the browser-facing
origin and set both Google sign-in credentials.

Start the invite email worker separately. Before release, verify email and
Google sign-in, a Paystack test-mode purchase, and invite delivery using the
configured test services and Gmail inbox.

## Vercel

Use the Hono framework preset and the directory containing `vercel.json` as
the project root. The deployment uses Node.js 22 for functions. Bun installs the locked
dependencies and runs Prisma client generation before type-checking the app. Set `DATABASE_URL` in Vercel for
the deployment environment, including the database path. Set
`BETTER_AUTH_URL` and `COMMERCE_API_ORIGIN` to the deployed HTTPS origin.

Run the invite email worker separately on a process host. The Vercel
deployment handles web requests and queues invite emails in MongoDB.
