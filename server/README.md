# 7TH SENSE API (Node + Express + Prisma + MySQL + Razorpay)

1. `cp .env.example .env` and fill in your MySQL connection and Razorpay test keys.
2. `npm install`
3. `npx prisma db push` (creates the tables in MySQL)
4. `npm run seed` (sample products and coupon 7TH10, plus an admin account created from ADMIN_EMAIL and ADMIN_PASSWORD in server/.env)
5. `npm run dev` (API on http://localhost:4000)

## Endpoints
Auth: POST /api/auth/register, /api/auth/login
Shop: GET /api/products?q=&category=&gender=&sort=lo|hi, GET /api/products/:id
Wishlist: GET/POST /api/wishlist(/:productId)
Cart: POST /api/cart/price  {items:[{variantId,qty}], coupon}
Orders: POST /api/orders (COD or RAZORPAY), POST /api/payments/verify, GET /api/orders
Admin (role ADMIN): products, variants (stock), orders (status updates), customers, reports, coupons

Prices, stock and coupons are always calculated on the server. Razorpay payments are confirmed by HMAC signature verification.

## Added (feature parity pass)
Categories tree with sub-categories: GET /api/categories. Product list supports category (includes children), tag (new-arrivals, trending-now), color, min/max price, sort=lo|hi|discount|rand, paging. Products return discountPercent and colors; look up by id or slug.
Login with OTP: POST /api/auth/otp/request, /api/auth/otp/verify (connect an SMS provider in sendSms). Lost password: POST /api/auth/forgot, /api/auth/reset (connect email in sendMail).
Saved cart: GET/PUT /api/cart. Reviews: GET/POST /api/products/:id/reviews, GET /api/reviews/featured (admin approves). Stores: GET /api/stores. Contact: POST /api/contact.
Admin: categories, review moderation, stores, contact messages. Create products with variants: [{color,size,stock}].
