import mongoose from 'mongoose';

// Cached across warm serverless invocations to avoid reconnecting per request.
let connection: Promise<typeof mongoose> | null = null;

export const connectDb = (): Promise<typeof mongoose> => {
  const uri = process.env.MONGODB_URI;
  if (!uri) return Promise.reject(new Error('MONGODB_URI is not set'));
  if (!connection) {
    connection = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 })
      .catch((err: unknown) => {
        connection = null;
        throw err;
      });
  }
  return connection;
};
