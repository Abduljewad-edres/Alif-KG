# ALIF KG — Kindergarten Management System

Full-stack MERN (MongoDB, Express.js, React.js, Node.js) Kindergarten Management System built according to the ALIF-KG SRS v1.1 specification, featuring Ethiopian Calendar (`E.C.`) support, English & Amharic (`አማርኛ`) bilingual UI, online payment receipt verification, and separate client/server deployment support.

## Tech Stack
- **Frontend:** React.js (Vite), React Router, Tailwind CSS, Lucide Icons, Axios
- **Backend:** Node.js, Express.js, Mongoose, JWT, bcryptjs, Multer, Helmet
- **Database:** MongoDB (with automatic in-memory fallback for local development when `USE_IN_MEMORY_DB=true`)
- **Currency & Payments:** Ethiopian Birr (ETB) — Telebirr, CBE Birr, and Manual Payment Verification

## Running Locally

### 1. Backend (`server/`)
```bash
cd server
npm install
npm run dev
```
The server starts on `http://localhost:5000` and automatically seeds initial accounts if the database is empty.

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
The Vite dev server starts on `http://localhost:5173` and proxies `/api` and `/uploads` to `http://localhost:5000`.

### 3. Automated Tests
```bash
cd server
npm test
```

## Deploying Client and Server Separately

### Backend (`server/`) — Render / Railway / Fly.io / VPS
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables** (see `server/.env.example`):
  - `NODE_ENV=production`
  - `MONGO_URI=mongodb+srv://...` (MongoDB Atlas connection string)
  - `USE_IN_MEMORY_DB=false`
  - `JWT_SECRET=<strong-random-secret>`
  - `CLIENT_URL=https://your-frontend-domain.vercel.app` (supports comma-separated origins)
  - Optional payment secrets: `TELEBIRR_APP_ID`, `TELEBIRR_APP_KEY`, `TELEBIRR_WEBHOOK_SECRET`, `CBE_BIRR_MERCHANT_ID`, `CBE_BIRR_WEBHOOK_SECRET`

### Frontend (`client/`) — Vercel / Netlify / Render Static Site
- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables** (see `client/.env.example`):
  - `VITE_API_URL=https://your-backend-domain.onrender.com/api`
- SPA routing rewrites are preconfigured in `client/vercel.json` (Vercel) and `client/public/_redirects` (Netlify / Render / Cloudflare Pages), and uploaded files (`/uploads/...`) automatically resolve against the backend origin derived from `VITE_API_URL`.

## Initial Accounts
- **Administrator:** `admin@alif.com` / `Ad123456`
- **Teacher 1:** `teacher1@alifkg.com` / `Password123!`
- **Parent 1:** `parent1@alifkg.com` / `Password123!`
