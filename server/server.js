import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';
import { seedIfEmpty } from './utils/seed.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    const seedRes = await seedIfEmpty();
    if (seedRes.seeded) {
      console.log('Seeded initial ALIF KG demo accounts and data.');
    }

    app.listen(PORT, () => {
      console.log(`ALIF KG server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
