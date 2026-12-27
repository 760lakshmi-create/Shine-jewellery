# Shine Jewelry — Standalone Project

The Shine Jewelry website, ready to run on your own computer.

## Requirements
- Node.js 18+ (https://nodejs.org)

## Setup
```bash
npm install
npm run dev
```
This starts the frontend and API together on one port (default: http://localhost:5173), with frontend hot reload. MongoDB must be configured using `DATABASE_URL`.

## Build for production
```bash
npm run build
npm start
```
The Express server serves both the built frontend and API from the same origin. Set the hosting provider's `PORT` environment variable, or use `API_PORT` locally.

## Delivery email

Render Free web services block outbound SMTP on ports 25, 465, and 587. Configure SendGrid's HTTPS API by adding `SENDGRID_API_KEY` and a verified `SENDGRID_FROM_EMAIL` to the Render service environment. When `SENDGRID_API_KEY` is set, delivery OTP email uses SendGrid over HTTPS. SMTP settings remain available for local development and paid hosts.

## MongoDB API setup
1. Install MongoDB locally, or create a MongoDB Atlas cluster.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your connection string.
3. Install dependencies, then start the combined development server:
```bash
npm install
npm run dev
```
4. Check `http://localhost:5173/api/health`. A successful connection returns `"database":"connected"`.

## Delivery partner dashboard

Set `ADMIN_API_KEY` and `DELIVERY_TOKEN_SECRET` in `.env`. The development server uses `VITE_PORT` (default 5173); production uses the hosting provider's `PORT`, or `API_PORT` locally. Delivery partners create their own accounts from `/delivery`; passwords are stored as bcrypt hashes. Delivery API sessions expire after seven days.

The admin dashboard at `/admin` has a **Delivery** section for viewing self-registered rider accounts and their availability, assigning unassigned orders to an available rider with a payout amount, and marking assignment payouts paid or pending. Admins need to sign in again after updating the API so the dashboard can store its protected API session.

Admin dashboard endpoints accept the admin bearer token from sign in (or the `x-admin-key` header for server-side API calls):

- `POST /api/delivery/signup` with `{ "name": "Rider Name", "email": "rider@example.com", "password": "at-least-8-chars" }`
- `GET /api/delivery/stats` returns the total and currently available delivery partner counts.
- `POST /api/admin/orders/:orderId/assign-delivery` with `{ "deliveryBoyId": "...", "payoutAmount": 100 }`
- `PATCH /api/admin/delivery-assignments/:assignmentId/payment` with `{ "paymentStatus": "paid" }` (or `pending`)

Delivery partners sign in with `POST /api/delivery/login` and send the returned bearer token in `Authorization` for `/api/delivery/me`, `/api/delivery/assignments`, and delivery actions. They can accept or reject offers, mark accepted orders out for delivery, send a delivery OTP to the customer's order email, then verify the OTP to mark the order delivered. Assignment history retains rejected and completed jobs along with payout amounts and payment status.

Delivery OTP email uses Nodemailer over SMTP. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, and `SMTP_PASS` in `.env`; `SMTP_FROM` is optional and defaults to `SMTP_USER`. The OTP expires after 10 minutes, is stored hashed in MongoDB, and allows up to five attempts. For Gmail, use an app password rather than your normal account password.

- `POST /api/delivery/assignments/:id/otp` sends a six-digit OTP to the order email.
- `POST /api/delivery/assignments/:id/verify-otp` with `{ "otp": "123456" }` verifies the code and marks the delivery complete.

## Customer order tracking and after-sales

After payment, the checkout confirmation links to `/track-order/:orderId`. Customers verify the order with the checkout email and see tracking events and an estimated delivery date. Customers can cancel before dispatch with a required reason, or request a return within seven days of delivery. Sellers review returns and confirm receipt after the customer accepts a pickup date. Admins can inspect order status, payment logs, cancellations, returns and refund requests in the **Order Control** dashboard section.

## Notes
- The API uses Express and Mongoose. Cart and wishlist are still stored in the browser's localStorage until API models/routes are added.
- All product images and the hero video are included under `public/`.
