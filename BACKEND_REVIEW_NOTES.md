# Moment Borka Backend — Review Notes

This revision is based on the supplied Moment Borka SRS v3.0 and the supplied backend source archive.

## Preserved API structure

Existing route prefixes and successful response envelopes were kept intact:
- `/api/v1/auth`
- `/api/v1/products`, `/api/v1/admin/products`
- `/api/v1/categories`, `/api/v1/admin/categories`
- `/api/v1/cart`
- `/api/v1/orders`, `/api/v1/admin/orders`
- `/api/v1/payments`, `/api/v1/admin/payments`
- `/api/v1/settings`, `/api/v1/admin/settings`
- `/api/v1/wholesale`, `/api/v1/admin/wholesale`
- `/api/v1/admin/dashboard`
- `/api/v1/admin/upload`

No real `.env` file or production secrets are included.

## Changes made

1. Environment validation now requires a 32-character JWT secret, validates port and bcrypt rounds, and treats ImageKit credentials as optional. Upload endpoints return 503 if ImageKit is not configured.
2. Added `.env.example`; `.gitignore` now ignores all `.env*` files except `.env.example`.
3. Removed request-body debug logging from login.
4. Added auth endpoint and public wholesale inquiry rate limits. The included limiter is process-local; use a shared Redis-backed store before horizontally scaling multiple backend instances.
5. Refresh-token rotation now uses an atomic compare-and-swap update so concurrent requests cannot both rotate the same session successfully. Refresh-token lifetime reads `REFRESH_TOKEN_EXPIRES_IN`.
6. Refresh/logout requests validate a supplied Origin against `CLIENT_URL`. Requests without an Origin header remain accepted for non-browser clients such as Postman.
7. Centralized error handling now maps common Mongoose, duplicate-key, Multer and malformed-JSON errors to safe client responses; unexpected 500 errors no longer expose their raw message.
8. Checkout now reads delivery configuration from Settings, supports SRS `deliveryCharge` and `freeDeliveryThreshold`, and preserves the existing inside/outside-Dhaka settings as fallback.
9. Checkout stock deductions are conditional and compensating rollback is performed if order creation/cart clearing fails.
10. Order status updates use a conditional update to prevent concurrent cancellation requests from restoring inventory twice.
11. Manual payment submission checks order ownership, method, exact server-calculated total, COD restrictions and duplicate pending submissions. The stored amount comes from the Order, not the client.
12. Payment verification/rejection uses conditional updates to reduce duplicate concurrent processing.
13. Public product-by-ID now hides inactive products; product search regex is escaped; category/product slug generation handles non-Latin names.
14. Category deletion is blocked while products still reference it; deactivation is the safer alternative.
15. Cart additions validate selected variants and total quantity against current stock.
16. Added four automated unit tests for token generation, verification, hashing and token-family uniqueness.
17. Added graceful HTTP server shutdown handling.

## Required environment variables

Copy `.env.example` to `.env`, then set your own values:
- `MONGODB_URI`
- `CLIENT_URL`
- `JWT_ACCESS_SECRET` (at least 32 characters, random and unique)
- Optional ImageKit keys only if image upload is needed

Do not send or commit the real `.env` file.

## Validation performed in this review

- `node --check` passed for all JavaScript files.
- `npm test` passed: 4 tests.
- Database-backed integration tests and Postman regression tests were not run in this environment because no MongoDB connection or user's Postman environment/collection was supplied.

## Postman regression tests to rerun

### Authentication
- Register new customer; duplicate email; login success/failure; disabled user.
- `GET /auth/me` with valid, missing, expired and malformed access tokens.
- Refresh success; missing/invalid/expired refresh token; rotate old token twice; verify family revocation after reuse.
- Logout; logout-all; password change invalidates all refresh sessions.
- Verify refresh cookie is HttpOnly, has the expected path, and is cleared on logout.
- Send a mismatched Origin to refresh/logout and expect 403. A Postman request without Origin remains supported.

### Authorization
- Customer access to customer APIs succeeds.
- Customer access to every `/admin/*` route returns 403.
- Unauthenticated protected request returns 401.
- Deactivated user cannot use protected APIs.

### Products, categories and cart
- Public listing/search/pagination/sort; inactive product ID returns 404.
- Category duplicate and invalid category IDs.
- Category delete with linked products returns 409.
- Add/update/remove/clear cart; unavailable variants and stock overrun are rejected.

### Orders and payments
- Checkout ignores client-supplied prices (the API does not accept price fields).
- Stock shortage prevents checkout.
- Force order creation failure after stock deduction and confirm stock is restored.
- Verify configured delivery fee/free-delivery threshold.
- Customer cannot access another customer's order.
- Concurrent cancel requests restore stock only once.
- Payment amount mismatch, wrong method, COD submission and duplicate transaction ID are rejected.
- Verify/reject the same payment concurrently; only one state transition succeeds.

### Upload and operations
- Image upload with ImageKit configured and without ImageKit configured.
- Invalid MIME type, missing file, file larger than 5MB, and more than five gallery files.
- Health endpoint, unknown route, malformed JSON, duplicate key and validation error responses.
