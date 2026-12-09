import mongoose from "mongoose";

export async function connectDB() {
    const uri = process.env.MONGO_URI || "mongodb://localhost:27017/queue";
    try {
        await mongoose.connect(uri);
        console.log("[db] MongoDB connected:", mongoose.connection.host);
    } catch (err) {
        console.error("[db] MongoDB connection failed:", err.message);
        process.exit(1);
    }
}
