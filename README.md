# Creator Studio

A Next.js marketplace application backed by Supabase (Auth, Postgres, and Storage).

## Requirements

- Node.js 20.9 or newer
- A Supabase project

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the values from **Supabase → Project Settings → API**:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
   NEXT_PUBLIC_BASE_URL=http://localhost:3000
   ```

   `SUPABASE_SERVICE_ROLE_KEY` is server-only. Never prefix it with `NEXT_PUBLIC_`, commit it, or expose it in browser code.

3. Ensure your Supabase database contains the tables and relationships used by the app (including `profiles`, `products`, `product_images`, `product_variants`, `cart_items`, `orders`, and `order_items`). Enable Row Level Security and add policies that restrict customer data to its owner. Product browsing also requires a public read policy for published products and their public related data.

4. Create a Supabase Storage bucket named `product-images`. Configure upload policies so authenticated creators can upload only to their own product folders, and public read access only if product images are intended to be public.

5. Start the app:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

## Useful scripts

```bash
npm run dev
npm run lint
npm run build
npm run start
```

## Notes

- Browser code uses only the Supabase publishable/anon key. Authenticated API routes validate the caller's bearer token and use a request-scoped Supabase client, so database Row Level Security remains in effect.
- Admin endpoints that require elevated access must keep the service-role key on the server and independently verify that the caller has an admin role.
- No database migration/schema file is included in this repository. The exact table columns, constraints, triggers, and RLS policies must match the queries in `app/api` and `lib`.
