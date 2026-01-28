import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI || '');
        console.log("MongoDB Connected");
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to connect to MongoDB';
        console.error(`Error: ${message}`);
        process.exit(1);
    }
};

export default connectDB;
