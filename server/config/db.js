import mongoose from 'mongoose';

let memoryServer = null;

export async function connectDB(uriOverride) {
  const mongoUri = uriOverride || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/alif_kg';

  try {
    if (process.env.USE_IN_MEMORY_DB === 'true' && !uriOverride) {
      throw new Error('USE_IN_MEMORY_DB enabled');
    }
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    if (process.env.NODE_ENV === 'production' && process.env.USE_IN_MEMORY_DB !== 'true') {
      console.error('MongoDB connection failed:', err.message);
      throw err;
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    const conn = await mongoose.connect(memUri);
    console.log('MongoDB connected (in-memory development instance)');
    return conn;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
