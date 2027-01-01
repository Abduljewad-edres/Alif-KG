import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';
import { seedIfEmpty } from './utils/seed.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    console.log('Starting ALIF KG server...');
    await connectDB();
    const seedRes = await seedIfEmpty();
    if (seedRes.seeded) {
      console.log('Seeded initial ALIF KG accounts and data.');
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`ALIF KG server running on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
