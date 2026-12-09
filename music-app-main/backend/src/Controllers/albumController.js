// Import filesystem helpers for removing uploaded album covers.
import fs from 'fs';
// Import path helpers for safe file paths.
import path from 'path';
// Import the album model for musician releases.
import Album from '../models/albumModel.js';
// Import songs to validate album membership.
import Music from '../models/musicModel.js';
// Import the shared upload directory and image upload middleware.
import { uploadAlbumCover, uploadDirectory } from '../middleware/uploadMiddleware.js';
// Import Cloudinary storage for release artwork when media credentials exist.
import { cloudinaryConfigured, uploadToCloudinary, deleteCloudinaryAsset } from '../config/cloudinary.js';

// Expose the album cover middleware to album routes.
export const uploadCover = uploadAlbumCover;
// Remove a stored album cover when it still exists.
const removeCoverFile = (url) => { if (!url) return; const filePath = path.join(uploadDirectory, path.basename(url)); if (fs.existsSync(filePath)) fs.unlinkSync(filePath); };
// Populate musician names and album track details for catalog responses.
const albumQuery = (query) => query.populate('artist', 'name').populate({ path: 'songs', populate: { path: 'artist', select: 'name' } });

// Return public active albums for listener discovery.
export const getPublicAlbums = async (req, res, next) => {
    // Catch database query errors.
    try {
        // Find active albums and populate their artists and songs.
        const albums = await albumQuery(Album.find({ status: 'active' }).sort({ createdAt: -1 }));
        // Return the public album catalog.
        return res.status(200).json({ albums });
    // Forward database errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return one public active album and its tracks.
export const getPublicAlbum = async (req, res, next) => {
    // Catch invalid identifiers and query errors.
    try {
        // Find the active album and populate artist and track details.
        const album = await albumQuery(Album.findOne({ _id: req.params.id, status: 'active' }));
        // Return not found when the album is missing or suspended.
        if (!album) return res.status(404).json({ message: 'Album not found.' });
        // Return the requested album.
        return res.status(200).json({ album });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return albums owned by the signed-in musician.
export const getMyAlbums = async (req, res, next) => {
    // Catch database query errors.
    try {
        // Find this musician's albums and populate their songs.
        const albums = await albumQuery(Album.find({ artist: req.user.id }).sort({ updatedAt: -1 }));
        // Return the musician's album collection.
        return res.status(200).json({ albums });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Create a musician-owned album with an optional cover image.
export const createAlbum = async (req, res, next) => {
    // Catch validation, upload, and database errors.
    try {
        // Require a title for the new album.
        if (!String(req.body.title || '').trim()) {
            // Remove an uploaded cover when album validation fails.
            if (req.file) removeCoverFile(`/uploads/${req.file.filename}`);
            // Tell the client which album field is required.
            return res.status(400).json({ message: 'Album title is required.' });
        }
        // Save album details and associate the signed-in musician as owner.
        // Upload the release cover to Cloudinary when configured.
        const cloudCover = req.file && cloudinaryConfigured() ? await uploadToCloudinary(req.file, { folder: 'santan/albums', resourceType: 'image' }) : null;
        // Save album details and choose its Cloudinary or local cover URL.
        const album = await Album.create({ title: req.body.title, description: req.body.description || '', artist: req.user.id, coverUrl: cloudCover?.url || (req.file ? `/uploads/${req.file.filename}` : ''), coverPublicId: cloudCover?.publicId || '' });
        // Remove the temporary cover after Cloudinary has stored it.
        if (cloudCover) removeCoverFile(`/uploads/${req.file.filename}`);
        // Return the created album document.
        return res.status(201).json({ message: 'Album created.', album });
    // Forward errors to centralized handling.
    } catch (error) {
        // Remove the uploaded cover when album creation fails.
        if (req.file) removeCoverFile(`/uploads/${req.file.filename}`);
        // Continue Express error handling.
        return next(error);
    }
};

// Update album details and optionally replace its cover image.
export const updateAlbum = async (req, res, next) => {
    // Catch validation, upload, and database errors.
    try {
        // Find only an album owned by the current musician.
        const album = await Album.findOne({ _id: req.params.id, artist: req.user.id });
        // Remove an uploaded cover if the target album is not owned by this musician.
        if (!album) {
            // Clean up the new cover file before returning not found.
            if (req.file) removeCoverFile(`/uploads/${req.file.filename}`);
            // Do not reveal albums belonging to another musician.
            return res.status(404).json({ message: 'Album not found.' });
        }
        // Keep the prior cover URL to remove the old file after replacement.
        const oldCover = album.coverUrl;
        // Keep the prior Cloudinary ID for replacement cleanup.
        const oldCoverPublicId = album.coverPublicId;
        // Update the title only when a new title was supplied.
        if (req.body.title !== undefined) album.title = req.body.title;
        // Update the description only when a new description was supplied.
        if (req.body.description !== undefined) album.description = req.body.description;
        // Replace the cover URL when a new cover file was uploaded.
        // Upload new artwork to Cloudinary when configured.
        const cloudCover = req.file && cloudinaryConfigured() ? await uploadToCloudinary(req.file, { folder: 'santan/albums', resourceType: 'image' }) : null;
        // Store the replacement Cloudinary URL or local upload URL.
        if (req.file) { album.coverUrl = cloudCover?.url || `/uploads/${req.file.filename}`; album.coverPublicId = cloudCover?.publicId || ''; }
        // Save the changed album metadata.
        await album.save();
        // Sync the displayed album title on every song in this album.
        await Music.updateMany({ albumId: album._id }, { $set: { album: album.title } });
        // Delete the previous cover after the new album details have been saved.
        // Remove the temporary local cover after Cloudinary accepted it.
        if (cloudCover) removeCoverFile(`/uploads/${req.file.filename}`);
        // Remove the previous cover asset after the new album is saved.
        if (req.file && oldCoverPublicId) await deleteCloudinaryAsset(oldCoverPublicId, 'image');
        else if (req.file && oldCover) removeCoverFile(oldCover);
        // Load the saved album with its tracks and musician name populated.
        const updatedAlbum = await albumQuery(Album.findById(album._id));
        // Return the updated album document.
        return res.status(200).json({ message: 'Album updated.', album: updatedAlbum });
    // Forward errors to centralized handling.
    } catch (error) {
        // Remove a cover file that could not be associated with a saved album.
        if (req.file) removeCoverFile(`/uploads/${req.file.filename}`);
        // Continue Express error handling.
        return next(error);
    }
};

// Delete a musician-owned album while preserving its songs as singles.
export const deleteAlbum = async (req, res, next) => {
    // Catch database and filesystem errors.
    try {
        // Delete only an album owned by the current musician.
        const album = await Album.findOneAndDelete({ _id: req.params.id, artist: req.user.id });
        // Return not found when the album does not belong to this musician.
        if (!album) return res.status(404).json({ message: 'Album not found.' });
        // Remove album links and titles from the remaining songs.
        await Music.updateMany({ albumId: album._id }, { $set: { albumId: null, album: '' } });
        // Delete the uploaded cover file when it exists.
        // Delete album artwork from Cloudinary when it is a managed asset.
        if (album.coverPublicId) await deleteCloudinaryAsset(album.coverPublicId, 'image');
        else removeCoverFile(album.coverUrl);
        // Confirm the album was deleted and its songs were preserved.
        return res.status(200).json({ message: 'Album deleted. Its songs remain in your catalog.' });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Add one of the musician's own songs to one of their albums.
export const addSongToAlbum = async (req, res, next) => {
    // Catch malformed identifiers and database errors.
    try {
        // Require the song identifier to add.
        if (!req.body.songId) return res.status(400).json({ message: 'Song ID is required.' });
        // Verify the target album belongs to this musician.
        const album = await Album.findOne({ _id: req.params.id, artist: req.user.id });
        // Do not reveal albums belonging to another musician.
        if (!album) return res.status(404).json({ message: 'Album not found.' });
        // Verify the selected song also belongs to this musician.
        const song = await Music.findOne({ _id: req.body.songId, artist: req.user.id });
        // Prevent adding songs from another artist's catalog.
        if (!song) return res.status(404).json({ message: 'Song not found in your catalog.' });
        // Add the track once to the album's ordered song list.
        if (!album.songs.some((id) => id.equals(song._id))) album.songs.push(song._id);
        // Save the updated album track list.
        await album.save();
        // Update the song's album relationship and display title.
        song.albumId = album._id;
        // Copy the album title into the track metadata for existing catalog clients.
        song.album = album.title;
        // Persist the song's album association.
        await song.save();
        // Remove this song from any other album references owned in the collection.
        await Album.updateMany({ _id: { $ne: album._id }, songs: song._id }, { $pull: { songs: song._id } });
        // Return the album with populated artist and song details.
        const updatedAlbum = await albumQuery(Album.findById(album._id));
        // Confirm the song was added to the album.
        return res.status(200).json({ message: 'Song added to album.', album: updatedAlbum });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Remove a song from a musician-owned album without deleting the song.
export const removeSongFromAlbum = async (req, res, next) => {
    // Catch malformed identifiers and database errors.
    try {
        // Find only an album owned by the current musician.
        const album = await Album.findOne({ _id: req.params.id, artist: req.user.id });
        // Return not found for albums owned by another account.
        if (!album) return res.status(404).json({ message: 'Album not found.' });
        // Remove the selected song reference from the album.
        album.songs = album.songs.filter((id) => !id.equals(req.params.songId));
        // Save the updated album track list.
        await album.save();
        // Clear the album relationship only when the song still points to this album.
        await Music.findOneAndUpdate({ _id: req.params.songId, artist: req.user.id, albumId: album._id }, { $set: { albumId: null, album: '' } });
        // Return the updated album with populated tracks.
        const updatedAlbum = await albumQuery(Album.findById(album._id));
        // Confirm that the song was removed from the album.
        return res.status(200).json({ message: 'Song removed from album. It remains in your catalog.', album: updatedAlbum });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};
