import mongoose from 'mongoose'

/**
 * Connects to MongoDB using MONGO_URI.
 * Returns true when connected and logs a warning without crashing if DB is unavailable.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/realestate_crm'

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    })
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`)
    return true
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`)
    return false
  }
}

export function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  }
  return states[mongoose.connection.readyState] || 'unknown'
}
