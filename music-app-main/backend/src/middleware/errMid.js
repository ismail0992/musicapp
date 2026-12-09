// Define Express error middleware with four parameters so Express recognizes it.
export const errorHandler = (error, req, res, next) => {
    // Use the error status when available and otherwise report a server error.
    const status = error.status || (error.name === 'MulterError' ? 400 : 500);
    // Log server-side errors while keeping responses predictable.
    if (status >= 500) console.error(error);
    // Return a JSON error message to the API client.
    return res.status(status).json({ message: error.message || 'Internal server error.' });
};
