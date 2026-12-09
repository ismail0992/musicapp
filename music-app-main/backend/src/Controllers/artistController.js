// Import the account model for musician profiles and listener follows.
import User from '../models/userModel.js';
// Import the music model for public artist song catalogs.
import Music from '../models/musicModel.js';
// Import the album model for artist release catalogs.
import Album from '../models/albumModel.js';
// Import upload storage for profile and banner image cleanup.
import fs from 'fs';
// Import path helpers for safe cleanup of uploaded image files.
import path from 'path';
// Import the shared media directory and image upload middleware.
import { uploadDirectory } from '../middleware/uploadMiddleware.js';
// Import Cloudinary storage for musician profile and banner artwork.
import { cloudinaryConfigured, uploadToCloudinary, deleteCloudinaryAsset } from '../config/cloudinary.js';

// Remove a stored image using only its generated upload filename.
const removeImage = (url) => { if (!url) return; const target = path.join(uploadDirectory, path.basename(url)); if (fs.existsSync(target)) fs.unlinkSync(target); };

// Find active musicians by name or biography for public discovery.
export const searchArtists = async (req, res, next) => {
    // Catch invalid query and database errors.
    try {
        // Escape regular expression characters supplied by the search box.
        const query = String(req.query.q || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Build a case-insensitive search across names and biographies.
        const filter = { role: 'musician', status: 'active', ...(query ? { $or: [{ name: { $regex: query, $options: 'i' } }, { artistBio: { $regex: query, $options: 'i' } }] } : {}) };
        // Load matching musicians alphabetically without exposing private account fields.
        const artists = await User.find(filter).select('name artistBio artistImageUrl artistBannerUrl createdAt').sort({ name: 1 }).limit(60).lean();
        // Add catalog, album, and stream counts to each musician profile.
        const withCounts = await Promise.all(artists.map(async (artist) => {
            // Count the musician's active public songs.
            const songCount = await Music.countDocuments({ artist: artist._id, status: 'active' });
            // Count the musician's active public albums.
            const albumCount = await Album.countDocuments({ artist: artist._id, status: 'active' });
            // Sum stream totals from active songs in the catalog.
            const totals = await Music.aggregate([{ $match: { artist: artist._id, status: 'active' } }, { $group: { _id: null, total: { $sum: '$streams' } } }]);
            // Return a public profile card with its summary numbers.
            return { ...artist, songCount, albumCount, totalStreams: totals[0]?.total || 0 };
        }));
        // Return the public musician search results.
        return res.status(200).json({ artists: withCounts });
    // Forward search and database errors to the shared handler.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return one musician profile with every active album and song.
export const getArtistCatalog = async (req, res, next) => {
    // Catch invalid identifiers and database lookup errors.
    try {
        // Find an active musician and select only public profile fields.
        const artist = await User.findOne({ _id: req.params.id, role: 'musician', status: 'active' }).select('name artistBio artistImageUrl artistBannerUrl createdAt');
        // Hide missing and suspended musician profiles from public discovery.
        if (!artist) return res.status(404).json({ message: 'Artist not found.' });
        // Fetch all active catalog songs in reverse release order.
        const songs = await Music.find({ artist: artist._id, status: 'active' }).populate('artist', 'name artistImageUrl').sort({ createdAt: -1 });
        // Fetch active albums and populate their ordered track lists.
        const albums = await Album.find({ artist: artist._id, status: 'active' }).populate('artist', 'name artistImageUrl').populate({ path: 'songs', match: { status: 'active' }, populate: { path: 'artist', select: 'name artistImageUrl' } }).sort({ createdAt: -1 });
        // Sum stream totals across the artist's active catalog.
        const totalStreams = songs.reduce((sum, song) => sum + song.streams, 0);
        // Return the artist, complete public catalog, and summary metrics.
        return res.status(200).json({ artist, songs, albums, stats: { songCount: songs.length, albumCount: albums.length, totalStreams } });
    // Forward query errors to the shared handler.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return the signed-in listener's followed musician profiles.
export const getFollowedArtists = async (req, res, next) => {
    // Catch database population errors.
    try {
        // Populate followed active musicians while excluding private account fields.
        const user = await User.findById(req.user.id).populate({ path: 'followedArtists', match: { role: 'musician', status: 'active' }, select: 'name artistBio artistImageUrl artistBannerUrl' });
        // Return followed profile cards, defaulting to an empty list.
        return res.status(200).json({ artists: (user?.followedArtists || []).filter(Boolean) });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Follow or unfollow an active musician for the signed-in listener.
export const toggleArtistFollow = async (req, res, next) => {
    // Catch invalid IDs and database update errors.
    try {
        // Verify that the selected account is an active musician.
        const artist = await User.findOne({ _id: req.params.artistId, role: 'musician', status: 'active' }).select('_id');
        // Reject nonexistent or suspended artist profiles.
        if (!artist) return res.status(404).json({ message: 'Artist not found.' });
        // Prevent a musician from following their own artist profile.
        if (String(artist._id) === req.user.id) return res.status(400).json({ message: 'You cannot follow your own artist profile.' });
        // Check if this artist already appears in the listener's followed list.
        const alreadyFollowing = (req.user.followedArtists || []).some((id) => id.equals(artist._id));
        // Remove an existing follow or add the new follow without duplicates.
        const update = alreadyFollowing ? { $pull: { followedArtists: artist._id } } : { $addToSet: { followedArtists: artist._id } };
        // Persist the follow change and return the resulting artist IDs.
        const user = await User.findByIdAndUpdate(req.user.id, update, { new: true }).select('followedArtists');
        // Return the new follow state for client feedback.
        return res.status(200).json({ following: !alreadyFollowing, artistIds: user.followedArtists.map(String) });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return the authenticated musician's editable public profile.
export const getMyArtistProfile = (req, res) => {
    // Return only the fields used to edit the public artist identity.
    return res.status(200).json({ profile: { name: req.user.name, artistBio: req.user.artistBio, artistImageUrl: req.user.artistImageUrl, artistBannerUrl: req.user.artistBannerUrl } });
};

// Update a musician's public biography, profile photo, and banner.
export const updateMyArtistProfile = async (req, res, next) => {
    // Catch validation, upload, and database errors.
    try {
        // Capture existing image URLs in case uploaded files replace them.
        const oldImage = req.user.artistImageUrl;
        // Capture the current profile image Cloudinary ID before editing.
        const oldImagePublicId = req.user.artistImagePublicId;
        // Capture the old banner URL for post-save cleanup.
        const oldBanner = req.user.artistBannerUrl;
        // Capture the current banner Cloudinary ID before editing.
        const oldBannerPublicId = req.user.artistBannerPublicId;
        // Upload an optional profile picture to Cloudinary when configured.
        const cloudImage = req.files?.image?.[0] && cloudinaryConfigured() ? await uploadToCloudinary(req.files.image[0], { folder: 'santan/artists', resourceType: 'image' }) : null;
        // Upload an optional artist banner to Cloudinary when configured.
        const cloudBanner = req.files?.banner?.[0] && cloudinaryConfigured() ? await uploadToCloudinary(req.files.banner[0], { folder: 'santan/artists', resourceType: 'image' }) : null;
        // Update the biography only when the field was supplied.
        if (req.body.artistBio !== undefined) req.user.artistBio = String(req.body.artistBio).slice(0, 1000);
        // Store the newly uploaded profile image when provided.
        if (req.files?.image?.[0]) { req.user.artistImageUrl = cloudImage?.url || `/uploads/${req.files.image[0].filename}`; req.user.artistImagePublicId = cloudImage?.publicId || ''; }
        // Store the newly uploaded banner image when provided.
        if (req.files?.banner?.[0]) { req.user.artistBannerUrl = cloudBanner?.url || `/uploads/${req.files.banner[0].filename}`; req.user.artistBannerPublicId = cloudBanner?.publicId || ''; }
        // Persist the musician profile changes.
        await req.user.save();
        // Remove the replaced profile image only after save succeeds.
        if (cloudImage) removeImage(`/uploads/${req.files.image[0].filename}`);
        // Remove the replaced profile image after the saved replacement is live.
        if (req.files?.image?.[0] && oldImagePublicId) await deleteCloudinaryAsset(oldImagePublicId, 'image');
        else if (req.files?.image?.[0] && oldImage) removeImage(oldImage);
        // Remove the replaced banner only after save succeeds.
        if (cloudBanner) removeImage(`/uploads/${req.files.banner[0].filename}`);
        // Remove the replaced banner after the saved replacement is live.
        if (req.files?.banner?.[0] && oldBannerPublicId) await deleteCloudinaryAsset(oldBannerPublicId, 'image');
        else if (req.files?.banner?.[0] && oldBanner) removeImage(oldBanner);
        // Return the updated public profile fields.
        return res.status(200).json({ message: 'Artist profile updated.', profile: { name: req.user.name, artistBio: req.user.artistBio, artistImageUrl: req.user.artistImageUrl, artistBannerUrl: req.user.artistBannerUrl } });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};
