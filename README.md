# Oraimo Tech Store — first website build

This is the first working storefront foundation. It is an independent retailer website, not the official Oraimo website.

## Included
- Responsive storefront and category navigation
- Product search and catalogue connected to Supabase
- Customer sign-up / sign-in
- Shopping bag stored in the browser session
- Order request creation using the `create_customer_order` database function
- Customer order history
- Admin product creation, product hiding, and order overview (after admin role is assigned)
- Netlify build configuration

## 1. Connect Supabase
1. Copy `.env.example` and rename the copy to `.env`.
2. In Supabase, open Project Settings → API Keys.
3. Copy the Project URL and Publishable key.
4. Put them in `.env`:

VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY

Do not put a Supabase secret/service-role key in this file. Never commit `.env` to GitHub.

## 2. Run locally
Install Node.js on a computer, then in this folder run:
- `npm install`
- `npm run dev`

For a production build:
- `npm run build`

## 3. Publish on Netlify
Upload the project to a GitHub repository and import that repository into Netlify.
Build command: `npm run build`
Publish directory: `dist`

In Netlify → Site configuration → Environment variables, add:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Redeploy after adding environment variables.

## Important before taking real orders
- The product table starts empty intentionally. Add only genuine products with supplier-confirmed names, prices, photos and stock.
- The checkout currently creates an order request but does not charge a customer. M-Pesa STK Push and verified payment callback are NOT implemented yet.
- Delivery fee is currently zero / not calculated. Configure actual delivery rules before launch.
- No WhatsApp number, business email, physical address, returns policy or warranty terms have been supplied yet.
- Admin role must be assigned securely after creating the owner's account. Do not expose admin or service-role credentials in the browser.
- Before production use, add server-side validation for delivery charges, order status changes, stock reservation/decrement, rate limiting, and verified payment callbacks.
- Configure Supabase Auth email settings and your production site URL / redirect URLs.
- Add a privacy policy, terms, delivery and returns information before launch.
