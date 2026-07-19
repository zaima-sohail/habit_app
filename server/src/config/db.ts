import dns from "dns";
import mongoose from "mongoose";

// Workaround for environments where SRV DNS lookups for mongodb+srv:// hang/fail
// (common on WSL, some corporate/ISP DNS). Safe to keep — just resolves via
// public DNS instead of the OS default.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

let isConnected = false;

export const connectDB = async (): Promise<void> => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI env var is missing.");
  }

  console.log("Connecting to MongoDB:", uri.replace(/\/\/.*@/, "//<credentials>@"));

  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(uri, {
      maxPoolSize: 20,   // tune based on your DB tier's connection limit / expected concurrent requests
      minPoolSize: 2,
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000,
    });

    isConnected = true;
    console.log("✅the MongoDB Connected Successfully");
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error);
    process.exit(1); // fail fast on boot — don't start serving requests with no DB
  }

  mongoose.connection.on("disconnected", () => {
    isConnected = false;
    console.warn("⚠️ MongoDB disconnected — attempting reconnect via driver");
  });

  mongoose.connection.on("reconnected", () => {
    isConnected = true;
    console.log("✅ MongoDB reconnected");
  });

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB runtime error:", err);
  });
};

export const isDbConnected = (): boolean => isConnected;