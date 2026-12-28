# ALIF KG — Kindergarten Management System

Full-stack MERN (MongoDB, Express.js, React.js, Node.js) Kindergarten Management System built according to the ALIF-KG SRS v1.1 specification.

## Tech Stack
- **Frontend:** React.js (Vite), React Router, Tailwind CSS, Lucide Icons, Axios
- **Backend:** Node.js, Express.js, Mongoose, JWT, bcryptjs, Multer, Helmet
- **Database:** MongoDB (with automatic in-memory fallback for zero-config local development when `USE_IN_MEMORY_DB=true`)
- **Currency & Payments:** Ethiopian Birr (ETB) — Telebirr, CBE Birr, and Manual Payment Verification

## Running Locally

### 1. Backend (`server/`)
```bash
cd server
npm install
npm start
```
The server starts on `http://localhost:5000` and automatically seeds demo accounts if the database is empty.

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

## Demo Accounts
- **Administrator:** `admin@alif.com` / `Ad123456`
- **Teacher 1:** `teacher1@alifkg.com` / `Password123!`
- **Parent 1:** `parent1@alifkg.com` / `Password123!`
