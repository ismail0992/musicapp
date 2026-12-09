// Import Mongoose for defining song documents.
import mongoose from 'mongoose';

// Define the metadata, file location, and stream count for each song.
const musicSchema = new mongoose.Schema({
    // Store the title shown in catalogs and search results.
    title: { type: String, required: true, trim: true },
    // Link the song to the musician who uploaded it.
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Preserve the original performing creator for imported or licensed tracks.
    creatorName: { type: String, trim: true, default: '' },
    // Store optional album information.
    album: { type: String, trim: true, default: '' },
    // Link the track to an album document when a musician adds it to an album.
    albumId: { type: mongoose.Schema.Types.ObjectId, ref: 'Album', default: null },
    // Store optional genre information.
    genre: { type: String, trim: true, default: '' },
    // Store the URL path used to play or download the audio.
    audioUrl: { type: String, required: true },
    // Store the Cloudinary public ID for managed audio cleanup.
    audioPublicId: { type: String, default: '' },
    // Keep the original name for user-friendly downloads.
    originalName: { type: String, required: true },
    // Store the URL of the optional uploaded track cover image.
    coverUrl: { type: String, default: '' },
    // Record the rights or Creative Commons license declared for the track.
    license: { type: String, enum: ['All rights reserved', 'CC0 1.0', 'CC BY 4.0', 'CC BY-SA 4.0', 'CC BY-NC 4.0', 'Custom'], default: 'All rights reserved' },
    // Store the public URL describing the selected license terms.
    licenseUrl: { type: String, default: '' },
    // Store the source page from which a licensed track was obtained.
    sourceUrl: { type: String, default: '' },
    // Store the attribution text required by some track licenses.
    attribution: { type: String, trim: true, default: '', maxlength: 500 },
    // Count how many times listeners have started a stream.
    streams: { type: Number, default: 0 },
    // Let administrators hide a song without permanently deleting it.
    status: { type: String, enum: ['active', 'suspended'], default: 'active' }
// Add createdAt and updatedAt timestamps to each song.
}, { timestamps: true });

// Register and export the song model.
const Music = mongoose.model('Music', musicSchema);
// Make the song model available to application modules.
export default Music;
