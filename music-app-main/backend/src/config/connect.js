// Import Mongoose to connect the API to MongoDB.
import mongoose from 'mongoose';

// Connect to the database URI supplied in the environment.
const connectDB = async () => {
    // Start a guarded block so connection errors can be reported clearly.
    try {
        // Use the configured URI or a local development database.
        const connection = await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/musicapp');
        // Print the connected MongoDB host for local debugging.
        console.log(`MongoDB connected: ${connection.connection.host}`);
    // Handle connection errors by stopping the server process.
    } catch (error) {
        // Write the database error message to the terminal.
        console.error(`MongoDB connection failed: ${error.message}`);
        // Exit so the application does not run without its database.
        process.exit(1);
    }
};

// Export the function used by the application entry point.
export default connectDB;
