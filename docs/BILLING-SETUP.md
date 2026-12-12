# ZYVORYN Billing Setup

## Implemented foundation
- Private subscription records are stored in `public.billing_subscriptions`.
- RLS allows each signed-in user to read only their own subscription.
- Browser clients cannot write subscription state.
- Checkout is created server-side from an allowlisted plan and interval.
- Paddle webhook signatures are checked against the raw request body with a five-second timestamp tolerance.
- Webhook event IDs are recorded for idempotency.
- Only verified provider events update subscription status.
- The customer portal uses short-lived authenticated Paddle portal sessions.

## Paddle account setup
1. Create a Paddle Billing account and complete seller verification.
2. Create a ZYVORYN SaaS product.
3. Create recurring monthly and yearly prices for Creator Plus, Creator Pro, and Studio.
4. Configure India INR and other country-specific price overrides, or enable automatic localized currency conversion.
5. Create an API key with transaction write, customer read, and customer portal session write permissions.
6. Create a notification destination at `https://YOUR_PRODUCTION_HOST/api/billing/webhook`.
7. Subscribe to `subscription.created`, `subscription.updated`, `subscription.canceled`, `subscription.paused`, `subscription.resumed`, and `subscription.past_due`.
8. Add the API key, notification secret, and six price IDs from `.env.example` to Vercel. All are server-only.
9. Use sandbox credentials and sandbox price IDs first. Complete a test purchase and verify webhook delivery before switching to production.

## Price display
Amounts shown on the membership page are proposed starting prices, not yet Paddle-confirmed localized totals. Final prices and taxes must be returned by Paddle price preview / checkout after catalog prices and regional overrides are configured. Do not market illustrative USD equivalents as guaranteed local prices.

## Production release gate
Do not enable production checkout until seller verification, checkout-domain approval, product/price setup, webhook delivery, sandbox purchase, cancellation, renewal, and payment-failure tests are complete.
