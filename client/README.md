# 7TH SENSE storefront (React + Vite)

Run the API first (7th-sense-api), then:

    npm install
    npm run dev      # http://localhost:5173, /api is proxied to http://localhost:4000

Set CLIENT_URL=http://localhost:5173 in the API .env so CORS and reset links work.
For production: `npm run build`, serve `dist/`, and set VITE_API_URL to your API origin.

Pages: Home, Shop (category tree, tag, gender, colour, price, sort, paging), Product (colour and size, stock, reviews, share, wishlist),
Cart drawer (coupon), Checkout (COD or Razorpay), Account (orders with tracking, wishlist), Visit Us, Contact, Policies, Reset password, Admin dashboard (/admin).
Login: password, OTP, sign up, lost password.

Before launch: replace the placeholder policy text, add real product photos (set the product image URL), connect SMS and email in the API.
