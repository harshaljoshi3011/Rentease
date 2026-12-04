# RentEase — Furniture & Appliance Rental Platform

A full-stack web application to browse, filter, and rent home furniture, appliances, and complete 1BHK packages with flexible 3, 6, and 12-month tenures.

## Tech Stack
- **Frontend:** React.js (Vite), CSS3, Lucide Icons
- **Backend:** Node.js, Express.js (Serverless-ready API routes)
- **Database:** MySQL (`database/schema.sql`) with automatic fallback support for instant cloud deployment
- **Deployment:** Vercel (`vercel.json` pre-configured)

## Project Structure
```text
RentEase/
├── api/
│   ├── db.js          # MySQL connection pool
│   ├── index.js       # Express API routes (/api/products, /api/cart, /api/orders)
│   └── seedData.js    # Fallback inventory dataset
├── client/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── ProductCard.jsx
│       │   └── CartDrawer.jsx
│       ├── data/fallbackProducts.js
│       ├── App.jsx
│       └── styles.css
├── database/
│   └── schema.sql     # MySQL tables & seed data
├── package.json
└── vercel.json
```

## Run Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. (Optional) Import `database/schema.sql` into MySQL and copy `.env.example` to `.env` with your MySQL credentials.
3. Start Express backend and React frontend:
   ```bash
   npm run server
   npm run dev
   ```

## Deploy to Vercel
1. Push this `RentEase` folder to a GitHub repository.
2. Import the repository into **Vercel** and click **Deploy** (`vercel.json` automatically builds the React frontend and mounts `/api/*` as Express serverless routes).
3. *(Optional)* Add `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `DB_PORT` in **Vercel → Settings → Environment Variables** to connect a hosted MySQL database (e.g., Aiven, TiDB Cloud, or Railway).
