# xzomato

A local Zomato-style food discovery, checkout, order tracking, and restaurant manager MVP built with Next.js App Router, TypeScript, Tailwind CSS, and MongoDB/Mongoose.

## MongoDB Atlas setup (Windows)

The Next.js app runs locally; Atlas hosts the MongoDB database, so you do not need to install or run MongoDB Community Server.

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas), create a project and cluster, then wait for the cluster to finish provisioning.
2. In **Database Access**, create a database user and save its username and password. This is separate from your Atlas website login.
3. In **Network Access**, add your current public IP address. Avoid `0.0.0.0/0` (allow access from anywhere) except for a brief, controlled diagnostic.
4. Choose **Connect → Drivers**, select Node.js, and copy the connection string. Replace its username/password placeholders and add `xzomato` as the database name in the path. It should look like:

   ```text
   mongodb+srv://<db_username>:<url_encoded_password>@<cluster-host>/xzomato?retryWrites=true&w=majority&appName=xzomato
   ```

   Replace every `<...>` placeholder with your actual value. If your password contains reserved URI characters such as `@`, `/`, `:`, or `#`, URL-encode the password before putting it in the URI.

5. From the project root (`D:\xzomato`), create `.env` from the checked-in example:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

   Set `MONGODB_URI` to your Atlas connection string. Set `JWT_SECRET` and `SEED_ADMIN_PASSWORD` to different, long random values:

   ```dotenv
   MONGODB_URI=mongodb+srv://<db_username>:<url_encoded_password>@<cluster-host>/xzomato?retryWrites=true&w=majority&appName=xzomato
   JWT_SECRET=paste-a-long-random-secret-here
   SEED_ADMIN_PASSWORD=paste-a-different-long-random-password-here
   ```

   Generate each random value in PowerShell, then paste the separate outputs into `.env`:

   ```powershell
   $bytes = New-Object byte[] 32
   $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
   $rng.GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   ```

   Keep `.env` private and do not commit it. Use `.env` (not only `.env.local`) so both Next.js and `npm run seed` read the same values.

6. Install, seed, and start the app:

   ```bash
   npm install
   npm run seed
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000). For demo login, use `demo@xzomato.com` / `Demo@1234`; for the manager panel use `admin@xzomato.com` and the `SEED_ADMIN_PASSWORD` you set in `.env`.

> **Warning:** `npm run seed` replaces the users, restaurants, menu items, and orders in the database named by `MONGODB_URI`. Point it only at a disposable development database.

If Atlas connections fail, check that your current IP is on the Network Access list, the database user's credentials are correct, and any reserved password characters are URL-encoded. The `xzomato` database is created on the first seed write.

## Deploy to Vercel

1. Push this repository to GitHub and import it from the Vercel dashboard. Vercel detects Next.js automatically; keep the project root and default build settings.
2. In **Project Settings → Environment Variables**, add `MONGODB_URI` (the production MongoDB Atlas connection string) and `JWT_SECRET` (a long, random secret generated as described above). Add them to every environment where you want the app to run, then redeploy after changing them.
3. Configure Atlas **Network Access** so the deployed Vercel functions can reach the cluster. Prefer a Vercel static egress IP with a matching Atlas allowlist entry where available. Do not expose a production database with an unrestricted `0.0.0.0/0` rule just to make deployment work.
4. If you want the demo catalog and accounts, set `MONGODB_URI` and a strong `SEED_ADMIN_PASSWORD` in a local `.env`, then run `npm run seed` once against a new, empty database. **Seeding deletes existing users, restaurants, menu items, and orders**; never run it against a database containing data you need to keep. The seeded admin uses that password, not a public default.

Do not add `.env` or production credentials to GitHub. `.env.example` contains only the variable names needed for local setup.

## Maps and images

Maps use Leaflet with OpenStreetMap tiles; no Google Maps key or billing account is needed. You can pan/zoom, click or drag the delivery pin, and search for an address. Address search and reverse lookup use the public OpenStreetMap Nominatim service and are deliberately user-triggered (not autocomplete) with a one-request-per-second client limit. Public OSM tiles/geocoding require internet access, attribution, and fair-use; they have no production SLA or guaranteed capacity. For a public/high-traffic deployment, switch to a provider or self-hosted service with an explicit usage agreement.

The map uses straight-line distance for local delivery-fee estimates, not road routing or live GPS. Tracking shows the simulated rider position as order status changes. Add restaurant photos under `public/images/restaurants/` and menu photos under `public/images/menu/`; MongoDB stores only static paths such as `/images/restaurants/butt-karahi.jpg` and `/images/menu/item-1.jpg`. The UI has visual fallbacks until photos are added.

## MVP notes

- Orders are Cash on Delivery only.
- `ZOMATO50` takes Rs. 50 off the item subtotal.
- The order tracking control simulates status progression; this is a local demo, not a rider GPS integration.
- Customer authentication uses an HTTP-only JWT cookie. Admin screens require the seeded admin account.
- Admins can create and edit orders, customer/admin accounts, menu items, and employee profiles. Archive/deactivate actions preserve related order history and can be restored; employee profiles do not have login accounts.
