# Bin Day Reminder

A web app for Auckland residents. Search for your address, see your upcoming
rubbish, recycling and food scraps collections, and get a push notification
the evening before each one.

## How it works

- **Address search and collection days** come from the Auckland Council
  "experience" site (`lib/council.ts`). It has no public API, so the client
  finds a session token the same way the council's own site does. The token
  is cached in memory and refreshed when it expires.
- **Notifications** are standard Web Push (`web-push` + `public/sw.js`). On
  iPhone, notifications only work once the site has been added to the Home
  Screen (iOS 16.4+).
- **Sign-ups** are stored in Upstash Redis (`lib/store.ts`). Each one is
  keyed by a hash of the push endpoint, so one device has one address.
  Locally, with no Redis configured, they go to `.data/subscribers.json`.
- **Daily run**: an external cron job calls `GET /api/cron/reminders` with
  `Authorization: Bearer $CRON_SECRET`. The route looks up tomorrow's
  collections (NZ time), once for each address, and pushes to each device
  signed up for that address. Subscriptions the push service reports as gone
  are deleted.

## Local development

```bash
pnpm install
cp .env.example .env.local   # then fill in the values
pnpm vapid                   # prints a VAPID key pair for .env.local
pnpm dev                     # or `pnpm dev:https` to test push on a LAN device
```

Push works on `http://localhost`. Other hosts need HTTPS.

Trigger a reminder run by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders
```

## Deploying to Vercel

1. Import the repo into Vercel.
2. Add **Upstash Redis** from the Vercel Marketplace (Storage tab). This
   sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. Set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
   and `CRON_SECRET`. Keep the same VAPID keys for good: changing them
   invalidates every existing subscription.
4. Point the external cron job at
   `https://<your-domain>/api/cron/reminders`, once a day in the evening NZ
   time (for example 6pm Pacific/Auckland), with the `Authorization` header
   above.
