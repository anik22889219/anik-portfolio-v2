import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const connectDB = async () => {
    if (!process.env.MONGODB_URI) {
        console.warn("⚠️ MONGODB_URI is not set in .env. Using fallback in-memory storage.");
        return false; // Indicate connection failed
    }

    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return true; // Indicate connection success
    } catch (error) {
        console.error(`Error connecting to MongoDB: ${error.message}`);
        console.warn("⚠️ Using fallback in-memory storage due to connection error.");
        return false;
    }
};

export default connectDB;
