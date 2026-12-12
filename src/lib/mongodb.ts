import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri && process.env.NODE_ENV !== "production") {
  console.warn("MONGODB_URI is not configured. API data will use the bundled demo catalog where supported.");
}

type CachedConnection = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
declare global {
  var mongooseCache: CachedConnection | undefined;
}

const cache = global.mongooseCache ?? { conn: null, promise: null };
global.mongooseCache = cache;

export async function connectToDatabase() {
  if (!uri) throw new Error("MONGODB_URI is required for this operation.");
  if (cache.conn) return cache.conn;
  if (!cache.promise) cache.promise = mongoose.connect(uri).catch((error) => {
    cache.promise = null;
    throw error;
  });
  cache.conn = await cache.promise;
  return cache.conn;
}
