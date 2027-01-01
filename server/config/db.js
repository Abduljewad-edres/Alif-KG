import mongoose from 'mongoose';

let memoryServer = null;

function sanitizeMongoUri(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let cleaned = raw.trim();
  // Strip accidental surrounding quotes pasted into hosting env dashboards
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  // Strip accidental KEY= prefix if pasted into Value field
  cleaned = cleaned.replace(/^(MONGO_URI|MONGODB_URI)\s*=\s*/i, '').trim();
  return cleaned;
}

export async function connectDB(uriOverride) {
  const rawUri =
    uriOverride ||
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    'mongodb://127.0.0.1:27017/alif_kg';

  const mongoUri = sanitizeMongoUri(rawUri);

  try {
    if (process.env.USE_IN_MEMORY_DB === 'true' && !uriOverride) {
      throw new Error('USE_IN_MEMORY_DB enabled');
    }
    if (!/^mongodb(\+srv)?:\/\//i.test(mongoUri)) {
      const prefixPreview = mongoUri.slice(0, 18);
      throw new Error(
        `Invalid MONGO_URI format (starts with "${prefixPreview}..."). Must start with mongodb:// or mongodb+srv://`
      );
    }
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 15000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    if (process.env.NODE_ENV === 'production' && process.env.USE_IN_MEMORY_DB !== 'true') {
      console.error('MongoDB connection failed:', err.message);
      throw err;
    }
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      const conn = await mongoose.connect(memUri);
      console.log('MongoDB connected (in-memory development instance)');
      return conn;
    } catch (memErr) {
      throw new Error(
        `Database connection failed (${err.message}). In production, set a valid MONGO_URI environment variable and whitelist 0.0.0.0/0 in MongoDB Atlas. (${memErr.message})`
      );
    }
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
