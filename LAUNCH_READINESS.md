# 7TH SENSE launch readiness

This repository is a development baseline, not a production-ready store yet. Complete and verify every item before accepting real orders.

## Code changes in this review pass
- Added the missing `rk` / `refresh` values to the React app context.
- Added Men, Women and Unisex selection to the admin product creation form.
- Removed hardcoded sample customer testimonials from the storefront; only approved database reviews are shown.
- Prevented inactive products from being fetched by direct product URL.
- Added cart line validation, duplicate variant consolidation and a maximum quantity guard on the server.
- Made stock decrements conditional and transactional to reduce overselling under concurrent checkout.
- Hardened Razorpay signature comparison and made payment verification idempotent for the same payment.
- Removed the publicly known seeded admin password; admin credentials now come from `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
- Removed the fake Mumbai store location from seed data. Add only real store details through the admin dashboard.

## Still required before production
- Complete payment lifecycle: verified Razorpay webhooks, payment-failure/cancellation handling, stock reservation/restore and reconciliation for delayed callbacks. Do not accept live payments until this is complete and tested.
- Add authentication and public API rate limiting, secure cookie/token strategy, production CORS allowlist, and security review.
- Connect real SMS and transactional email providers; current send functions are placeholders.
- Complete real privacy, terms, shipping, returns/refunds, cancellation and size-guide policies.
- Confirm shipping provider/process, delivery charges, COD rules, tax/GST treatment, customer support details and business address.
- Configure production database, backups, monitoring, domain, HTTPS and deployment secrets.
- Replace sample products/images/prices/stock with real catalogue information and verify image usage rights.
- Run end-to-end tests for signup, login, cart, coupons, COD, online payment success/failure, order status, refunds, mobile layout and admin access.

## Environment
Copy `server/.env.example` to `server/.env` and fill every value. Never commit `.env` or share live API secrets. Use Razorpay test keys until the complete payment lifecycle has passed testing.
