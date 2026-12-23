# E-commerce REST API

Node.js, Express, MongoDB and Mongoose project demonstrating atomic updates, multi-document transactions, aggregation pipelines, `$lookup`, `$match`, filtering, authentication, validation, CORS and Helmet.

## Requirements

- Node.js 20 or newer
- MongoDB replica set or MongoDB Atlas
- npm

MongoDB transactions require a replica set or sharded cluster. A standalone MongoDB server does not support multi-document transactions.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure the values.

3. Ensure the MongoDB URI points to a replica set or Atlas deployment.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Start production:

   ```bash
   npm start
   ```

## API endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/products` | Public |
| POST | `/api/products` | Admin |
| GET | `/api/cart` | Authenticated |
| POST | `/api/cart/items` | Authenticated |
| DELETE | `/api/cart/items/:productId` | Authenticated |
| POST | `/api/orders/checkout` | Authenticated |
| GET | `/api/orders/mine` | Authenticated |
| GET | `/api/orders/admin/sales-summary` | Admin |

## Product filtering

Example:

```text
GET /api/products?page=1&limit=10&search=phone&minPrice=100000&maxPrice=500000&category=CATEGORY_OBJECT_ID
```

Prices are represented as integer paise to avoid floating-point currency arithmetic.

## Checkout

Send a bearer token and a unique idempotency key:

```http
POST /api/orders/checkout
Authorization: Bearer ACCESS_TOKEN
Idempotency-Key: a-unique-checkout-request-id
```

The checkout transaction conditionally decrements inventory, creates the order and clears the cart. Any transactional failure rolls back all these database changes.

## Aggregation examples

The product listing pipeline uses:

- `$match` for search, category, active status and price filters
- `$lookup` to join category information
- `$unwind` to flatten the category result
- `$project` to shape the response
- `$sort` for ordering
- `$facet` for paginated data and total count

Order history uses `$match` and `$lookup` to join current product details. Sales summary uses `$match`, `$unwind`, `$lookup`, `$group` and `$project`.

## Important production notes

- The sample creates orders with `PENDING` status. Payment confirmation and order-state transitions must be implemented using a payment provider's verified webhook before treating an order as paid.
- Add payment reservation expiry and inventory release for abandoned or failed payments.
- Use a shared Redis-backed rate-limit store when running multiple application instances.
- Add request logging, monitoring, integration tests and automated backups before production deployment.
- Review pagination limits and regex search behavior for large datasets. Consider MongoDB text indexes or Atlas Search for production search.
- Protect admin account creation; do not allow clients to choose their own role.
- Cart upserts can encounter duplicate-key races for simultaneous first-time cart creation. Handle duplicate-key errors by retrying the update.
- The sample aggregation joins current product details for display, while order item names and prices remain historical snapshots.
- The sample does not implement payment processing, refresh tokens, order cancellation/refunds or stock reservation expiry.
