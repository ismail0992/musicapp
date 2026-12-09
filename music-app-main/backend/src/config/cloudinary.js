// Import crypto to create Cloudinary's signed upload and deletion requests.
import crypto from 'crypto';
// Import filesystem helpers for reading and cleaning temporary uploads.
import fs from 'fs';

// Check whether all server-only Cloudinary credentials are configured.
export const cloudinaryConfigured = () => Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

// Create Cloudinary's SHA-1 signature from sorted request parameters.
const signParameters = (parameters) => crypto.createHash('sha1').update(`${Object.keys(parameters).sort().map((key) => `${key}=${parameters[key]}`).join('&')}${process.env.CLOUDINARY_API_SECRET}`).digest('hex');

// Upload a temporary file using the signed Cloudinary Upload API.
export const uploadToCloudinary = async (file, { folder, resourceType = 'image' }) => {
    // Fail clearly when the account credentials have not been configured.
    if (!cloudinaryConfigured()) throw new Error('Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in the backend .env file.');
    // Build the signed upload parameters for the Cloudinary account.
    const parameters = { folder, timestamp: Math.floor(Date.now() / 1000) };
    // Create a multipart body containing the signature and uploaded bytes.
    const form = new FormData();
    // Add the temporary media file bytes to the request body.
    form.append('file', new Blob([await fs.promises.readFile(file.path)], { type: file.mimetype }), file.originalname);
    // Add the media folder to Cloudinary metadata.
    form.append('folder', folder);
    // Add the request timestamp required by signed uploads.
    form.append('timestamp', String(parameters.timestamp));
    // Add the public API key while keeping the secret on the server.
    form.append('api_key', process.env.CLOUDINARY_API_KEY);
    // Add the server-generated authentication signature.
    form.append('signature', signParameters(parameters));
    // Send the file to the selected Cloudinary media endpoint.
    const response = await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`, { method: 'POST', body: form });
    // Read the Cloudinary response JSON.
    const result = await response.json();
    // Return a clear provider error if upload failed.
    if (!response.ok) throw new Error(result.error?.message || 'Cloudinary upload failed.');
    // Return only the stable delivery URL and asset identifier.
    return { url: result.secure_url, publicId: result.public_id };
};

// Delete a Cloudinary asset with a signed destroy request.
export const deleteCloudinaryAsset = async (publicId, resourceType = 'image') => {
    // Skip deletion when no Cloudinary asset ID is stored.
    if (!publicId || !cloudinaryConfigured()) return;
    // Create a timestamp for the signed destroy request.
    const parameters = { public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
    // Build the form body for the Cloudinary destroy endpoint.
    const form = new FormData();
    // Include the target asset's public identifier.
    form.append('public_id', publicId);
    // Include the request timestamp used in the signature.
    form.append('timestamp', String(parameters.timestamp));
    // Include the public API key.
    form.append('api_key', process.env.CLOUDINARY_API_KEY);
    // Include the server-generated signature.
    form.append('signature', signParameters(parameters));
    // Request asset deletion from the proper Cloudinary resource endpoint.
    const response = await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${resourceType}/destroy`, { method: 'POST', body: form });
    // Throw when Cloudinary rejects asset cleanup.
    if (!response.ok) throw new Error('Cloudinary asset deletion failed.');
};
