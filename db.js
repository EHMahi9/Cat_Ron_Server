import { MongoClient, ServerApiVersion } from "mongodb";
import dotenv from "dotenv";
import dns from "node:dns";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config(); // fallback

// Fix DNS SRV lookup on local Windows dev where default ISP DNS does not resolve mongodb+srv records
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch {
  // Ignore in restricted environments
}

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017";
const dbName = process.env.DB_NAME || "booknook_db";

const client = new MongoClient(uri, {
  connectTimeoutMS: 10000,
  serverSelectionTimeoutMS: 10000,
  maxPoolSize: 10,
  retryWrites: true,
});

let dbInstance = null;
let isConnecting = false;

export async function connectDB() {
  if (dbInstance) return dbInstance;
  if (isConnecting) {
    // Wait briefly for active attempt
    await new Promise((r) => setTimeout(r, 500));
    if (dbInstance) return dbInstance;
  }

  isConnecting = true;
  try {
    await client.connect();
    dbInstance = client.db(dbName);
    console.log(`✅ Successfully connected to MongoDB database: ${dbName}`);
    return dbInstance;
  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message || error);
    throw error;
  } finally {
    isConnecting = false;
  }
}

export function getDB() {
  if (dbInstance) return dbInstance;
  // If not yet connected, return lazy db from client
  try {
    return client.db(dbName);
  } catch {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
}

export { client };
