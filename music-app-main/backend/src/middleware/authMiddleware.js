// Import JWT helpers for validating bearer tokens.
import jwt from 'jsonwebtoken';
// Import users so tokens can be checked against current account status.
import User from '../models/userModel.js';

// Verify the bearer token and attach the active account to the request.
export const authenticateToken = async (req, res, next) => {
    // Read the authorization header if the client sent one.
    const authorization = req.headers.authorization || '';
    // Extract a token only when the header uses the Bearer scheme.
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    // Reject requests that do not contain a bearer token.
    if (!token) return res.status(401).json({ message: 'Authentication token required.' });
    // Catch invalid JWTs and database lookup errors.
    try {
        // Verify the signature and expiration using the configured secret.
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        // Find the account identified by the JWT subject.
        const user = await User.findById(payload.sub);
        // Reject deleted and suspended accounts.
        if (!user || user.status !== 'active') return res.status(401).json({ message: 'Account is unavailable.' });
        // Share the account with the route handler and following middleware.
        req.user = user;
        // Continue to the requested route.
        return next();
    // Handle invalid and expired tokens with an authentication response.
    } catch (error) {
        // Respond with a client-facing error and do not continue the request.
        return res.status(401).json({ message: 'Invalid or expired token.' });
    }
};

// Create middleware that permits only the listed account roles.
export const authorizeRoles = (...roles) => (req, res, next) => {
    // Continue only when the authenticated account has an allowed role.
    if (roles.includes(req.user?.role)) return next();
    // Reject authenticated accounts whose role is not permitted.
    return res.status(403).json({ message: 'You do not have permission to do this.' });
};
