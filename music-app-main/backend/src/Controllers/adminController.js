// Import filesystem helpers for removing music files during deletion.
import fs from 'fs';
// Import path helpers for safe upload directory file paths.
import path from 'path';
// Import account model for administrative account management.
import User from '../models/userModel.js';
// Import music model for song management and service totals.
import Music from '../models/musicModel.js';
// Import album model to remove musician-owned releases with their account.
import Album from '../models/albumModel.js';
// Import playlist model to clean up playlists owned by a deleted account.
import Playlist from '../models/playlistModel.js';
// Import Cloudinary cleanup for managed musician and catalog media.
import { deleteCloudinaryAsset } from '../config/cloudinary.js';
// Import moderation reports and administrator audit records.
import ModerationReport from '../models/moderationReportModel.js';
import AdminAudit from '../models/adminAuditModel.js';

// Resolve the project's upload directory for file cleanup.
const uploadDirectory = path.resolve('uploads');
// Delete a local upload safely using only the saved filename.
const removeStoredFile = (url) => { if (!url || !String(url).startsWith('/uploads/')) return; const filePath = path.join(uploadDirectory, path.basename(url)); if (fs.existsSync(filePath)) fs.unlinkSync(filePath); };

// Record one administrator change so role and status updates can be reviewed later.
const recordAdminChange = (req, action, targetType, targetId, targetLabel, fromValue, toValue) => AdminAudit.create({ actor: req.user.id, action, targetType, targetId: String(targetId), targetLabel, fromValue: String(fromValue ?? ''), toValue: String(toValue ?? '') });

// Return recent moderation reports and administrative changes for the oversight page.
export const getAdminActivity = async (req, res, next) => {
    // Catch database query and population errors.
    try {
        // Load the two independent review lists together, newest first and bounded in size.
        const [reports, audit] = await Promise.all([
            ModerationReport.find().sort({ createdAt: -1 }).limit(200).populate('reportedBy', 'name email').lean(),
            AdminAudit.find().sort({ createdAt: -1 }).limit(200).populate('actor', 'name email').lean()
        ]);
        // Return both queues for the admin-only activity view.
        return res.status(200).json({ reports, audit });
    // Forward failures to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Update a report's moderation state without deleting its report history.
export const updateReportStatus = async (req, res, next) => {
    // Catch invalid status and database errors.
    try {
        // Permit only states represented in the moderation workflow.
        if (!['open', 'reviewed', 'resolved', 'dismissed'].includes(req.body.status)) return res.status(400).json({ message: 'Choose a valid moderation status.' });
        // Load the report first so we can log its previous state.
        const report = await ModerationReport.findById(req.params.id);
        // Return not found when the report no longer exists.
        if (!report) return res.status(404).json({ message: 'Report not found.' });
        // Save the new review state.
        const previousStatus = report.status;
        report.status = req.body.status;
        await report.save();
        // Record the administrator action in the audit trail.
        if (previousStatus !== report.status) await recordAdminChange(req, 'report.status_changed', 'report', report.id, report.targetLabel, previousStatus, report.status);
        // Return the updated report for immediate UI feedback.
        return res.status(200).json({ report });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return total account, song, and stream counts for the admin dashboard.
export const getStats = async (req, res, next) => {
    // Catch database count and aggregation errors.
    try {
        // Run independent count queries together for faster results.
        const [musicCount, userCount, musicianCount, streamTotals] = await Promise.all([Music.countDocuments(), User.countDocuments({ role: 'user' }), User.countDocuments({ role: 'musician' }), Music.aggregate([{ $group: { _id: null, total: { $sum: '$streams' } } }])]);
        // Return the requested service totals.
        return res.status(200).json({ musicCount, userCount, musicianCount, totalStreams: streamTotals[0]?.total || 0 });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return all accounts without their password hashes.
export const getAllUsers = async (req, res, next) => {
    // Catch database errors.
    try {
        // Select only public and administrative account fields.
        const users = await User.find().select('name email role status createdAt').sort({ createdAt: -1 });
        // Return the account list.
        return res.status(200).json({ users });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return every song, including songs suspended from public catalogs.
export const getAllSongs = async (req, res, next) => {
    // Catch database query and artist population errors.
    try {
        // Load all song statuses and include the artist's public profile fields.
        const songs = await Music.find().populate('artist', 'name email').sort({ createdAt: -1 });
        // Return the complete catalog and its number of songs.
        return res.status(200).json({ count: songs.length, songs });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return every album and its artist for administrative review.
export const getAllAlbums = async (req, res, next) => {
    // Catch database query and population errors.
    try {
        // Load all album statuses and include artist and track summaries.
        const albums = await Album.find().populate('artist', 'name email').populate({ path: 'songs', select: 'title status streams' }).sort({ createdAt: -1 });
        // Return the complete album review list and its total.
        return res.status(200).json({ count: albums.length, albums });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Suspend or restore an album without deleting its song catalog.
export const editAlbumStatus = async (req, res, next) => {
    // Catch validation and database errors.
    try {
        // Permit only active or suspended album states.
        if (!['active', 'suspended'].includes(req.body.status)) return res.status(400).json({ message: 'Status must be active or suspended.' });
        // Save the requested album visibility status.
        const previous = await Album.findById(req.params.id).select('title status');
        const album = await Album.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true }).populate('artist', 'name');
        // Report when the album identifier does not exist.
        if (!album) return res.status(404).json({ message: 'Album not found.' });
        // Keep a durable audit entry when an album's status actually changes.
        if (previous?.status !== album.status) await recordAdminChange(req, 'album.status_changed', 'album', album.id, album.title, previous?.status, album.status);
        // Return the updated album status for the admin interface.
        return res.status(200).json({ message: 'Album status updated.', album });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Change an account role or suspend and restore an account.
export const editUser = async (req, res, next) => {
    // Catch validation and database errors.
    try {
        // Prepare an allowlisted update object.
        const updates = {};
        // Load the existing values so the audit event records the exact transition.
        const previous = await User.findById(req.params.id).select('name role status');
        if (!previous) return res.status(404).json({ message: 'Account not found.' });
        // Validate role changes before including them in the update.
        if (req.body.role !== undefined) {
            // Permit only the three supported account roles.
            if (!['user', 'musician', 'admin'].includes(req.body.role)) return res.status(400).json({ message: 'Invalid role.' });
            // Apply the validated role change.
            updates.role = req.body.role;
        }
        // Validate account status changes before including them.
        if (req.body.status !== undefined) {
            // Permit only active or suspended account states.
            if (!['active', 'suspended'].includes(req.body.status)) return res.status(400).json({ message: 'Invalid status.' });
            // Apply the validated status change.
            updates.status = req.body.status;
        }
        // Update the selected account and return its safe fields.
        const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).select('name email role status');
        // Return not found when the account identifier does not exist.
        if (!user) return res.status(404).json({ message: 'Account not found.' });
        // Record each changed role or account status as its own audit event.
        if (previous.role !== user.role) await recordAdminChange(req, 'user.role_changed', 'account', user.id, user.name, previous.role, user.role);
        if (previous.status !== user.status) await recordAdminChange(req, 'user.status_changed', 'account', user.id, user.name, previous.status, user.status);
        // Return the updated account summary.
        return res.status(200).json({ message: 'Account updated.', user });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Delete a user or musician and every song in their catalog.
export const deleteUser = async (req, res, next) => {
    // Catch database and filesystem errors.
    try {
        // Prevent an administrator from deleting their own active account.
        if (req.params.id === req.user.id) return res.status(400).json({ message: 'Admins cannot delete their own account.' });
        // Delete the selected account.
        const user = await User.findByIdAndDelete(req.params.id);
        // Report when the account does not exist.
        if (!user) return res.status(404).json({ message: 'Account not found.' });
        // Find and remove all songs belonging to that account.
        const songs = await Music.find({ artist: user.id });
        // Remove each uploaded audio file if it still exists.
        for (const song of songs) {
            // Delete each audio track file.
            // Delete Cloudinary audio when the song has a provider ID.
            if (song.audioPublicId) await deleteCloudinaryAsset(song.audioPublicId, 'video');
            // Otherwise delete the legacy file stored on the backend.
            else removeStoredFile(song.audioUrl);
            // Delete each track cover image.
            removeStoredFile(song.coverUrl);
        }
        // Find albums belonging to the deleted musician.
        const albums = await Album.find({ artist: user.id });
        // Delete every uploaded album cover image.
        for (const album of albums) { if (album.coverPublicId) await deleteCloudinaryAsset(album.coverPublicId, 'image'); else removeStoredFile(album.coverUrl); }
        // Delete the musician's Cloudinary profile image when present.
        if (user.artistImagePublicId) await deleteCloudinaryAsset(user.artistImagePublicId, 'image');
        // Delete the musician's Cloudinary banner image when present.
        if (user.artistBannerPublicId) await deleteCloudinaryAsset(user.artistBannerPublicId, 'image');
        // Remove the musician's album documents.
        await Album.deleteMany({ artist: user.id });
        // Remove the account's catalog records from MongoDB.
        await Music.deleteMany({ artist: user.id });
        // Remove playlists owned by the deleted account.
        await Playlist.deleteMany({ owner: user.id });
        // Remove the deleted musician's tracks from other listeners' playlists.
        await Playlist.updateMany({}, { $pull: { songs: { $in: songs.map((song) => song._id) } } });
        // Confirm the account and its catalog have been deleted.
        return res.status(200).json({ message: 'Account and catalog deleted.' });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Suspend or restore a song without deleting its catalog record.
export const editSongStatus = async (req, res, next) => {
    // Catch validation and database errors.
    try {
        // Require an explicit supported song status.
        if (!['active', 'suspended'].includes(req.body.status)) return res.status(400).json({ message: 'Status must be active or suspended.' });
        // Save the validated status and return the changed song.
        const previous = await Music.findById(req.params.id).select('title status');
        const song = await Music.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
        // Report when the requested song does not exist.
        if (!song) return res.status(404).json({ message: 'Song not found.' });
        // Keep a durable audit entry when a song's status actually changes.
        if (previous?.status !== song.status) await recordAdminChange(req, 'song.status_changed', 'song', song.id, song.title, previous?.status, song.status);
        // Return the updated song status.
        return res.status(200).json({ message: 'Song status updated.', song });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Permanently remove a song and its uploaded audio file.
export const deleteSong = async (req, res, next) => {
    // Catch database and filesystem errors.
    try {
        // Delete the song record from MongoDB.
        const song = await Music.findByIdAndDelete(req.params.id);
        // Report when the song does not exist.
        if (!song) return res.status(404).json({ message: 'Song not found.' });
        // Delete the song audio file.
        // Delete Cloudinary audio when the song has a provider ID.
        if (song.audioPublicId) await deleteCloudinaryAsset(song.audioPublicId, 'video');
        // Otherwise delete the legacy file stored on the backend.
        else removeStoredFile(song.audioUrl);
        // Delete the song cover image.
        removeStoredFile(song.coverUrl);
        // Remove this song from listener playlists.
        await Playlist.updateMany({ songs: song._id }, { $pull: { songs: song._id } });
        // Remove this song from musician albums.
        await Album.updateMany({ songs: song._id }, { $pull: { songs: song._id } });
        // Confirm the song and its file are removed.
        return res.status(200).json({ message: 'Song deleted.' });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};
