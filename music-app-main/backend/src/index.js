// Load environment settings before initializing the database or server.
import 'dotenv/config';
// Import Express to create the HTTP application.
import express from 'express';
// Import CORS middleware for browser-based frontends.
import cors from 'cors';
// Import the database connection function.
import connectDB from './config/connect.js';
// Import public registration and login routes.
import authRoutes from './routes/authRoutes.js';
// Import user profile, discovery, stream, and download routes.
import userRoutes from './routes/userRoutes.js';
// Import musician catalog routes.
import musicRoutes from './routes/musicRoutes.js';
// Import musician album management routes.
import albumRoutes from './routes/albumRoutes.js';
// Import administrator management routes.
import adminRoutes from './routes/adminRoutes.js';
// Import centralized Express error handling.
import { errorHandler } from './middleware/errMid.js';

// Create the Express application instance.
const app = express();
// Read the configured port or use the local development default.
const PORT = process.env.PORT || 3000;
// Stop startup when no secret is configured for signing JWTs.
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be set in the environment.');
// Enable cross-origin requests for web clients.
app.use(cors());
// Parse JSON request bodies.
app.use(express.json());
// Parse URL-encoded form bodies.
app.use(express.urlencoded({ extended: false }));
// Expose uploaded audio files under a stable URL prefix.
app.use('/uploads', express.static('uploads'));
// Mount public registration and login endpoints.
app.use('/api/auth', authRoutes);
// Mount user profile and listener endpoints.
app.use('/api/user', userRoutes);
// Mount musician catalog endpoints.
app.use('/api/musician/songs', musicRoutes);
// Mount musician album management endpoints.
app.use('/api/musician/albums', albumRoutes);
// Mount administrator management endpoints.
app.use('/api/admin', adminRoutes);
// Return a short response from the API root.
app.get('/', (_req, res) => res.status(200).json({ message: 'Music API is running.' }));
// Send route and upload errors through the centralized error handler.
app.use(errorHandler);

// Connect to MongoDB before accepting HTTP requests.
await connectDB();
// Start listening after the database connection has succeeded.
app.listen(PORT, () => console.log(`Music API listening at http://localhost:${PORT}`));

// Export the app to support reuse by other modules.
export default app;
