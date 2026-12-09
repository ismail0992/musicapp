// Import Express to define authentication routes.
import express from 'express';
// Import registration and login handlers.
import { registerUser, login } from '../Controllers/authController.js';

// Create a router for public authentication endpoints.
const router = express.Router();
// Register a new user or musician account.
router.post('/register', registerUser);
// Authenticate an account and return a JWT.
router.post('/login', login);
// Export the router for mounting by the application.
export default router;
