# Security and online payments

This site is a front end. **Card details must never be typed into, sent to, or stored by this site.** Guests pay on the payment company's own secure page (hosted checkout). Done this way, PCI DSS compliance stays at the lightest level (SAQ A).

## What is in the code now
- `assets/js/pay.js`: the browser side. A **demo gateway** stands in for the real one so the flow can be shown without moving money. Payments are recorded in a `payments` list (reference, amount, status).
- Room reservations (deposit or in full) and gym membership can be paid online. Restaurant, bar and spa stay pay at the table or at the door.
- Settings (manager, Payments): gateway, deposit percentage, gym fee, optional or required online payment.

## What the server MUST do before real money is taken
The demo keeps data in each visitor's browser. That is not safe for payments. A real back end must:

1. **Create the transaction on the server** with the secret key. The **server decides the amount** from its own price list and the dates. Never trust an amount sent by the browser.
2. **Keep secret keys out of the code and out of GitHub.** Use server environment variables and restricted keys.
3. **Verify the webhook signature** from the gateway, then **verify the transaction with the gateway's API** (amount, currency, status, reference) before marking anything paid. Make this idempotent so a repeated webhook does not double-fulfil.
4. **Never mark paid from the browser** (a success page or URL is not proof of payment).
5. Staff and manager sign-in on the server: hashed passwords, two-factor sign-in for manager and reception, lockout after failed attempts, role checks on every request. Remove the demo accounts.
6. Check ownership on every request so a guest can only see their own bookings and receipts.
7. HTTPS everywhere, HSTS, secure and HttpOnly cookies, and a strict **Content Security Policy**. Keep third-party scripts to a minimum on the payment page. PCI DSS 4.0.1 asks you to inventory and monitor the scripts on it (requirements 6.4.3 and 11.6.1).
8. Escape all user text (chat, feedback, notes) when displaying it and validate input on the server.
9. Rate-limit sign-in, chat and form endpoints. Log failed logins and refunds, and alert on unusual activity.
10. Back up the database, keep software updated, and run an independent penetration test before launch.
11. Nigeria Data Protection Act 2023: privacy notice, lawful basis, secure storage, and breach notification to the regulator (NDPC). Confirm the exact duties with a Nigerian lawyer or data protection officer.

## Connecting a real gateway
Add an adapter in `Pay.adapters` (for example `paystack`) that asks your server to create the transaction and then opens the gateway pop-up or redirects. Keep the same return values (`paid`, `failed`, `cancelled`) and let your webhook confirm the result on the server.

## Supabase set-up (added)
- Guest and staff sign-in use Supabase Auth (hashed passwords, sessions). The demo accounts and browser-side hashing apply only in demo mode.
- Access is enforced in the database with Row Level Security (see `supabase/migrations/001_schema.sql`): guests see only their own requests, orders and chats; staff roles see only their own sections; only the manager can change money and alert settings; payments can be written only by the server (service role), never by a browser.
- Only the project URL and the public `anon` key appear in the website. The `service_role` key and database password must never be committed.
- Still to do before real money: the payment Edge Function with signed-webhook verification, manager two-step sign-in, bot check and rate limits on sign-up, a real email sender, backups, and an independent penetration test.
