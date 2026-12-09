// Import Mongoose for defining album documents.
import mongoose from 'mongoose';

// Define album metadata and its musician-owned track references.
const albumSchema = new mongoose.Schema({
    // Link the album to its musician owner.
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Store the album title displayed in catalogs.
    title: { type: String, required: true, trim: true, maxlength: 100 },
    // Store optional public album details.
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    // Store the URL of the uploaded album cover image.
    coverUrl: { type: String, default: '' },
    // Store the Cloudinary public ID for managed cover cleanup.
    coverPublicId: { type: String, default: '' },
    // Keep ordered references to songs included in the album.
    songs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Music' }],
    // Allow administrators to hide an album without deleting it.
    status: { type: String, enum: ['active', 'suspended'], default: 'active' }
// Track album creation and update timestamps.
}, { timestamps: true });

// Register the album collection model.
const Album = mongoose.model('Album', albumSchema);
// Export the model to album and administration controllers.
export default Album;
