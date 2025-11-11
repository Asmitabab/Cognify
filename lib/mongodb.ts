let cached = (global as any).mongoose || { conn: null, promise: null };

export async function connectToDatabase() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    const mongoose = await import("mongoose");
    const MONGODB_URI = process.env.MONGODB_URI;
    if (!MONGODB_URI) throw new Error("MONGODB_URI not defined in env");

    try {
      cached.promise = mongoose.connect(MONGODB_URI, {
        dbName: "quiz-app",
        bufferCommands: false,
      });
    } catch (error) {
      cached.promise = null;
      throw new Error("Failed to connect to MongoDB: " + (error as Error).message);
    }
  }

  cached.conn = await cached.promise;
  (global as any).mongoose = cached; // ✅ persist in global for hot reload
  return cached.conn;
}
