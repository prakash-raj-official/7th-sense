
# 7TH SENSE full stack store (React + Node + MySQL)

One project, two parts:
- server/  Node + Express + Prisma + MySQL + Razorpay (the API, port 4000)
- client/  React + Vite storefront and admin (the website, port 5173 in development)

## Run it (first time)
1. Install Node.js LTS and MySQL Community Server (with MySQL Workbench if you like). Remember the root password you set.
2. Open a terminal in this folder (the one with this README) and run:

       npm run setup

   This installs everything and creates server/.env.
3. Open server/.env and set DATABASE_URL, for example:
   mysql://root:YourPassword@localhost:3306/seventhsense
   (If the password has special characters like @ # / :, replace them with their URL codes, e.g. @ becomes %40.)
   Also set JWT_SECRET to a unique random secret of at least 32 characters, ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 12 characters. Keep CLIENT_URL=http://localhost:5173 for local development. Never commit server/.env or share it publicly.
4. Create the database, tables and sample data (once only):

       npm run db:setup

5. Start the whole store with one command:

       npm run dev

6. Open http://localhost:5173
   Admin: use the ADMIN_EMAIL and ADMIN_PASSWORD values you configured in server/.env, then go to http://localhost:5173/admin. Do not reuse these credentials elsewhere.

## Every day after that
    npm run dev

## Start over with fresh sample data
    npm run db:reset      (deletes all data in the store's database)

## Single-server mode (like a live site)
    npm run build
    npm start
Then open http://localhost:4000. The API also serves the website.

## Razorpay
Put your test keys in server/.env (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) and restart.

# 7th-sense
7TH SENSE – A Full-Stack Men's Fashion E-Commerce Platform built with React, Node.js, Express.js, Prisma ORM, and MySQL. Features include user authentication, OTP verification, product browsing, shopping cart, checkout, payment integration, order tracking, and an admin dashboard for managing products and orders.
 6de218a402ecd773fdf293dd2e6f18829feb0a98
