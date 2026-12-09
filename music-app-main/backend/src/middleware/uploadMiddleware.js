// Import filesystem helpers for preparing the public uploads directory.
import fs from 'fs';
// Import path helpers for safe extension handling.
import path from 'path';
// Import Multer to handle multipart file uploads.
import multer from 'multer';

// Resolve the shared local directory used by audio and image uploads.
export const uploadDirectory = path.resolve('uploads');
// Ensure uploaded files have a destination on a fresh installation.
fs.mkdirSync(uploadDirectory, { recursive: true });
// Store files using random names so user-supplied filenames cannot overwrite files.
const storage = multer.diskStorage({
    // Save every accepted upload in the shared media directory.
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    // Preserve the extension while prefixing each file with a unique value.
    filename: (_req, file, callback) => callback(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(file.originalname).toLowerCase()}`)
});
// Create a client error for rejected file types.
const invalidType = (message) => { const error = new Error(message); error.status = 400; return error; };

// Accept audio tracks and image covers with a 25 MB per-file limit.
export const uploadSongFiles = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 }, fileFilter: (_req, file, callback) => file.fieldname === 'audio' && file.mimetype.startsWith('audio/') || file.fieldname === 'cover' && file.mimetype.startsWith('image/') ? callback(null, true) : callback(invalidType('Use an audio file for audio and an image file for cover.')) });
// Accept album cover images up to 5 MB.
export const uploadAlbumCover = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, callback) => file.mimetype.startsWith('image/') ? callback(null, true) : callback(invalidType('Album covers must be image files.')) });
// Accept separate profile and banner images up to 5 MB each.
export const uploadArtistImages = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, callback) => file.mimetype.startsWith('image/') ? callback(null, true) : callback(invalidType('Artist profile images must be image files.')) });
