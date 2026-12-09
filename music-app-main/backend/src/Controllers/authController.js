// Import bcrypt for checking submitted passwords against their hashes.
import bcrypt from 'bcrypt';
// Import JWT signing support for creating login tokens.
import jwt from 'jsonwebtoken';
// Import the account model for registration and login.
import User from '../models/userModel.js';

// Create a new user or musician account.
export const registerUser = async (req, res, next) => {
    // Catch validation and database errors and pass them to error middleware.
    try {
        // Read the submitted registration fields.
        const { name, email, password } = req.body;
        // Default public registrations to the standard user role.
        const role = req.body.role || 'user';
        // Require all basic account credentials.
        if (!name || !email || !password) return res.status(400).json({ message: 'Name, email, and password are required.' });
        // Allow users to choose musician status, but never self-register as admin.
        if (!['user', 'musician'].includes(role)) return res.status(400).json({ message: 'Role must be user or musician.' });
        // Create the account; the model hashes the password before saving.
        const user = await User.create({ name, email, password, role });
        // Return safe profile data without exposing the password hash.
        return res.status(201).json({ message: 'Account created.', user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    // Pass errors to the shared error handler.
    } catch (error) {
        // Convert duplicate email errors into a conflict response.
        if (error.code === 11000) return res.status(409).json({ message: 'Email is already registered.' });
        // Forward all other errors to the error middleware.
        return next(error);
    }
};

// Verify credentials and return a JWT for authenticated requests.
export const login = async (req, res, next) => {
    // Catch database errors and forward them to the shared error handler.
    try {
        // Find the email and explicitly include the hidden password hash.
        const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() }).select('+password');
        // Compare the submitted password only when an account was found.
        const passwordMatches = user && await bcrypt.compare(req.body.password || '', user.password);
        // Use one response for unknown emails and incorrect passwords.
        if (!passwordMatches) return res.status(401).json({ message: 'Invalid email or password.' });
        // Refuse login for accounts suspended by an administrator.
        if (user.status !== 'active') return res.status(403).json({ message: 'Account is suspended.' });
        // Sign a token that identifies the account and expires after the configured duration.
        const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
        // Return the token and safe account profile fields.
        return res.status(200).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    // Forward database and token errors to the shared error handler.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};
