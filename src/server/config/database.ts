import mongoose from "mongoose";

export async function connectDB() {
  let uri = process.env.MONGODB_URI;
  
  if (!uri) {
    console.error(">>> ERROR: MONGODB_URI is not defined in environment variables.");
    return false;
  }

  // Sanitize URI: Remove < > from password if user pasted it with brackets
  if (uri.includes("<") && uri.includes(">")) {
    console.log(">>> Detected brackets in MONGODB_URI. Attempting to sanitize...");
    uri = uri.replace(/<([^>]+)>/, "$1");
  }
  
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
    });
    console.log(">>> MongoDB Connected Successfully");
    return true;
  } catch (error) {
    console.error(">>> MongoDB Connection Failed:", error);
    return false;
  }
}

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}
