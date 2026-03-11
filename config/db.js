import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;
const connectDB = async () => {
  if (!MONGO_URI) {
    console.error(" MONGO_URI is missing from environment variables");
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(MONGO_URI, {
      dbName: "socialMedia",
    });

    console.log(` MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(` MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
