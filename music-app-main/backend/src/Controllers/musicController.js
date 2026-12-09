// Import filesystem helpers for checking and removing uploaded files.
import fs from 'fs';
// Import path helpers for safe file paths.
import path from 'path';
// Import the song model for catalog operations.
import Music from '../models/musicModel.js';
// Import album and playlist models for keeping references clean after song deletion.
import Album from '../models/albumModel.js';
// Import playlist model to remove deleted tracks from listeners' playlists.
import Playlist from '../models/playlistModel.js';
// Import the shared upload directory and song file middleware.
import { uploadDirectory, uploadSongFiles } from '../middleware/uploadMiddleware.js';
// Import Cloudinary media storage while retaining local storage for unconfigured development.
import { cloudinaryConfigured, uploadToCloudinary, deleteCloudinaryAsset } from '../config/cloudinary.js';

// Expose the shared song upload middleware to musician routes.
export const uploadSongMedia = uploadSongFiles;

// Remove a stored local media file when it still exists.
const removeStoredFile = (url) => { if (!url || !String(url).startsWith('/uploads/')) return; const filePath = path.join(uploadDirectory, path.basename(url)); if (fs.existsSync(filePath)) fs.unlinkSync(filePath); };

// Add a new audio track to the signed-in musician's catalog.
export const createSong = async (req, res, next) => {
    // Catch validation and database errors.
    try {
        // Require an uploaded file before creating a catalog record.
        const audioFile = req.file || req.files?.audio?.[0];
        // Read the optional track cover image URL supplied by the musician.
        const coverUrl = String(req.body.coverUrl || '').trim();
        // Allow only publicly reachable HTTP or HTTPS image URLs.
        if (coverUrl && !/^https?:\/\//i.test(coverUrl)) return res.status(400).json({ message: 'Track cover must be a valid HTTP or HTTPS image URL.' });
        // Require the audio track before creating the catalog item.
        if (!audioFile) {
            // Remove a cover upload that arrived without its required audio file.
            // Tell the client which multipart field must contain the track.
            return res.status(400).json({ message: 'Upload an audio file using the audio field.' });
        }
        // Remove the uploaded file when its required title is missing.
        if (!req.body.title) {
            // Delete the unused file to avoid leaving an orphaned upload.
            removeStoredFile(`/uploads/${audioFile.filename}`);
            // Remove the optional cover file when title validation fails.
            // Tell the client that a title is required.
            return res.status(400).json({ message: 'Song title is required.' });
        }
        // Upload audio to Cloudinary when credentials exist, otherwise use local storage.
        const cloudAudio = cloudinaryConfigured() ? await uploadToCloudinary(audioFile, { folder: 'santan/audio', resourceType: 'video' }) : null;
        // Save song metadata, audio location, and the supplied cover URL.
        // Save declared license details and source attribution with the audio.
        // Save the original creator, declared license, and source attribution.
        const song = await Music.create({ title: req.body.title, album: req.body.album, genre: req.body.genre, artist: req.user.id, creatorName: req.body.creatorName || '', audioUrl: cloudAudio?.url || `/uploads/${audioFile.filename}`, audioPublicId: cloudAudio?.publicId || '', originalName: audioFile.originalname, coverUrl, license: req.body.license || 'All rights reserved', licenseUrl: req.body.licenseUrl || '', sourceUrl: req.body.sourceUrl || '', attribution: req.body.attribution || '' });
        // Remove the temporary local audio after Cloudinary has accepted it.
        if (cloudAudio) removeStoredFile(`/uploads/${audioFile.filename}`);
        // Return the created catalog item.
        return res.status(201).json({ message: 'Song uploaded.', song });
    // Forward errors to centralized handling.
    } catch (error) {
        // Remove a file when metadata creation fails.
        // Remove only temporary files left after failed persistence.
        for (const file of Object.values(req.files || {}).flat()) removeStoredFile(`/uploads/${file.filename}`);
        // Remove the single audio upload when it could not be saved.
        if (req.file) removeStoredFile(`/uploads/${req.file.filename}`);
        // Continue Express error handling.
        return next(error);
    }
};

// List the signed-in musician's catalog with stream totals.
export const getMySongs = async (req, res, next) => {
    // Catch database errors.
    try {
        // Find songs owned by the current musician, newest first.
        const songs = await Music.find({ artist: req.user.id }).sort({ createdAt: -1 });
        // Sum stream counts across the musician's catalog.
        const totalStreams = songs.reduce((total, song) => total + song.streams, 0);
        // Return the catalog and total listener streams.
        return res.status(200).json({ songs, totalStreams });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Edit metadata for a song owned by the signed-in musician.
export const updateSong = async (req, res, next) => {
    // Catch validation and database errors.
    try {
        // Copy only editable metadata fields from the request body.
        const updates = {};
        // Read a replacement public track cover URL from the request body.
        const coverUrl = req.body.coverUrl === undefined ? undefined : String(req.body.coverUrl).trim();
        // Reject unsafe or malformed non-empty cover URLs.
        if (coverUrl && !/^https?:\/\//i.test(coverUrl)) return res.status(400).json({ message: 'Track cover must be a valid HTTP or HTTPS image URL.' });
        // Accept a new song title when provided.
        if (req.body.title !== undefined) updates.title = req.body.title;
        // Accept a new album name when provided.
        if (req.body.album !== undefined) updates.album = req.body.album;
        // Accept a new genre when provided.
        if (req.body.genre !== undefined) updates.genre = req.body.genre;
        // Accept the track's declared license when supplied.
        if (req.body.license !== undefined) updates.license = req.body.license;
        // Accept the original performing creator when supplied.
        if (req.body.creatorName !== undefined) updates.creatorName = req.body.creatorName;
        // Accept a link to the track's license terms.
        if (req.body.licenseUrl !== undefined) updates.licenseUrl = req.body.licenseUrl;
        // Accept a link to the original track source.
        if (req.body.sourceUrl !== undefined) updates.sourceUrl = req.body.sourceUrl;
        // Accept attribution text required by the license.
        if (req.body.attribution !== undefined) updates.attribution = req.body.attribution;
        // Apply the supplied cover URL or allow it to be cleared.
        if (coverUrl !== undefined) updates.coverUrl = coverUrl;
        // Find only a song owned by the current musician.
        const song = await Music.findOne({ _id: req.params.id, artist: req.user.id });
        // Remove a newly uploaded cover when this musician does not own the song.
        if (!song) {
            // Delete the orphaned image before returning the not found response.
            // Report when the song is missing or belongs to another musician.
            return res.status(404).json({ message: 'Song not found in your catalog.' });
        }
        // Apply the validated metadata fields to the owned document.
        Object.assign(song, updates);
        // Save changes while running model validators.
        await song.save();
        // Return the updated catalog item.
        return res.status(200).json({ message: 'Song updated.', song });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Delete a song owned by the signed-in musician and its audio file.
export const deleteSong = async (req, res, next) => {
    // Catch malformed IDs and filesystem errors.
    try {
        // Delete only a catalog entry owned by the current musician.
        const song = await Music.findOneAndDelete({ _id: req.params.id, artist: req.user.id });
        // Report when the song does not exist in this musician's catalog.
        if (!song) return res.status(404).json({ message: 'Song not found in your catalog.' });
        // Build a safe file path using only the stored filename.
        if (song.audioPublicId) await deleteCloudinaryAsset(song.audioPublicId, 'video');
        else removeStoredFile(song.audioUrl);
        // Remove the uploaded cover image when it exists.
        // Remove playlist references to the deleted track.
        await Playlist.updateMany({ songs: song._id }, { $pull: { songs: song._id } });
        // Remove album references to the deleted track.
        await Album.updateMany({ songs: song._id }, { $pull: { songs: song._id } });
        // Confirm the catalog item and file have been deleted.
        return res.status(200).json({ message: 'Song deleted.' });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Let a signed-in listener download an active song file.
export const downloadSong = async (req, res, next) => {
    // Catch malformed IDs and file access errors.
    try {
        // Find an active song to prevent downloads of suspended music.
        const song = await Music.findOne({ _id: req.params.id, status: 'active' });
        // Return not found if the song is missing or suspended.
        if (!song) return res.status(404).json({ message: 'Song not found.' });
        // Redirect managed Cloudinary audio to its secure delivery URL.
        if (/^https:\/\//i.test(song.audioUrl)) return res.redirect(song.audioUrl);
        // Resolve the stored filename safely within the upload directory.
        const filePath = path.join(uploadDirectory, path.basename(song.audioUrl));
        // Send the audio as a download using its original filename.
        return res.download(filePath, song.originalName);
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};
