# LAAVIYA — Razorpay Test Mode Implementation Report

**Date:** 2026-12-31  
**Mode:** Razorpay Test Mode (`INR`)

---

## 1. Completed Functionality

1. **Razorpay Node.js SDK Configuration**
   - Installed `razorpay` in `backend/package.json`.
   - Configured lazy SDK initialization in `backend/config/razorpay.js` using `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from `backend/.env`.
   - Added `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` to `backend/config/env.js` and `backend/.env.example`.

2. **Server-Side Razorpay Order Creation (`POST /api/payments/razorpay/order`)**
   - Validates order ownership (authenticated user or guest order email).
   - Rejects already paid or cancelled orders.
   - Uses the server-verified `Order.totalAmount` (product prices, quantities, coupon discounts, shipping) and converts INR to paise (`Math.round(totalAmount * 100)`).
   - Idempotently reuses an existing `created` `Payment` document if one already exists for the same order and amount.

3. **Server-Side Payment Signature Verification (`POST /api/payments/razorpay/verify`)**
   - Verifies `razorpay_signature` using HMAC-SHA256 (`RAZORPAY_KEY_SECRET`) and `crypto.timingSafeEqual`.
   - Fetches the live payment from Razorpay (`razorpay.payments.fetch(razorpayPaymentId)`) and verifies:
     - `order_id === razorpayOrderId`
     - `currency === 'INR'`
     - `amount === Math.round(order.totalAmount * 100)`
     - `status === 'captured'` (or captures if `authorized`)
   - Atomically transitions `Order` (`paymentStatus: 'paid'`, `orderStatus: 'confirmed'`) using `findOneAndUpdate({ _id, paymentStatus: { $ne: 'paid' } })` to prevent duplicate stock deductions.
   - Deducts `Product.variants.$.stockQuantity`, recalculates `totalStock`, and marks stock reservations `'consumed'`.

4. **Failure, Cancellation & Interruption Handling**
   - `POST /api/payments/razorpay/failure` records failed payment attempts without prematurely cancelling the 15-minute stock reservation.
   - `CheckoutPage.jsx` handles `modal.ondismiss` by keeping the reservation active so the customer can retry payment or cancel & edit cart.

5. **Secure Webhook Handling (`POST /api/payments/razorpay/webhook`)**
   - Captures `req.rawBody` in `backend/app.js` for exact payload hashing.
   - Verifies `X-Razorpay-Signature` against `RAZORPAY_WEBHOOK_SECRET` with `crypto.timingSafeEqual`.
   - Idempotently processes `payment.captured` and `payment.failed`.

6. **Frontend Razorpay Standard Checkout (`frontend/src/pages/CheckoutPage.jsx`)**
   - Dynamically loads `https://checkout.razorpay.com/v1/checkout.js`.
   - Replaces the placeholder payment banner with **Pay ₹... with Razorpay** and renders a confirmed order view after backend verification succeeds.

---

## 2. Modified & Created Files

### Backend
- `backend/package.json` (added `razorpay`)
- `backend/config/env.js`
- `backend/.env.example`
- `backend/config/razorpay.js` *(new)*
- `backend/app.js`
- `backend/services/paymentService.js` *(new)*
- `backend/controllers/paymentController.js` *(new)*
- `backend/routes/paymentRoutes.js` *(new)*
- `backend/routes/index.js`

### Frontend
- `frontend/src/services/api.js`
- `frontend/src/pages/CheckoutPage.jsx`

---

## 3. Test Results

- **Frontend Production Build (`cd frontend; npm run build`):** Passed (`✓ 2294 modules transformed`, `✓ built in 5.21s`).
- **Backend Integration Suite (`cd backend; npm test`):** Passed (`6/6` tests passed, `0` failed).
- **Webhook Testing:** **Not yet verified** against live Razorpay webhook delivery (requires a public HTTPS tunnel and `RAZORPAY_WEBHOOK_SECRET`).

---

## 4. Pending Tasks / Manual Configuration

1. Start an HTTPS tunnel to your local backend (`http://localhost:5000`), e.g.:
   ```powershell
   ngrok http 5000
   ```
2. In **Razorpay Dashboard (Test Mode)** → **Webhooks** → **Add New Webhook**:
   - **Webhook URL:** `https://<your-ngrok-domain>/api/payments/razorpay/webhook`
   - **Active Events:** `payment.captured`, `payment.failed`
   - **Secret:** Set a webhook secret and add it to `backend/.env` as `RAZORPAY_WEBHOOK_SECRET=...`.
3. Restart the backend (`cd backend; npm run dev`) and run a test payment to verify live webhook delivery.
