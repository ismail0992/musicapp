// Import the song model for public catalogs and stream reporting.
import Music from '../models/musicModel.js';
// Import listening history to keep personal plays separate from platform streams.
import ListeningHistory from '../models/listeningHistoryModel.js';
// Import report and target models used by the moderation submission endpoint.
import ModerationReport from '../models/moderationReportModel.js';
import Album from '../models/albumModel.js';
import User from '../models/userModel.js';
import mongoose from 'mongoose';

// Return active songs liked by the authenticated listener.
export const getLikedSongs = async (req, res, next) => {
    // Catch database lookup and population errors.
    try {
        // Reload the account and populate liked tracks and their artist names.
        const user = await req.user.constructor.findById(req.user.id).populate({ path: 'likedSongs', match: { status: 'active' }, populate: { path: 'artist', select: 'name' } });
        // Return the account's liked catalog.
        return res.status(200).json({ songs: user.likedSongs });
    // Forward database errors to the shared Express handler.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Add a song to or remove it from the authenticated account's liked tracks.
export const toggleLikedSong = async (req, res, next) => {
    // Catch invalid identifiers and database update errors.
    try {
        // Confirm the selected song is currently available.
        const song = await Music.findOne({ _id: req.params.songId, status: 'active' });
        // Reject deleted or suspended tracks.
        if (!song) return res.status(404).json({ message: 'Song not found.' });
        // Determine whether this song is already in the account's liked list.
        const alreadyLiked = req.user.likedSongs.some((songId) => songId.equals(song._id));
        // Remove an existing like or add a new one atomically.
        const update = alreadyLiked ? { $pull: { likedSongs: song._id } } : { $addToSet: { likedSongs: song._id } };
        // Save the updated list and return its current song IDs.
        const user = await req.user.constructor.findByIdAndUpdate(req.user.id, update, { new: true }).select('likedSongs');
        // Return the like state for immediate client feedback.
        return res.status(200).json({ liked: !alreadyLiked, songIds: user.likedSongs.map(String) });
    // Forward database errors to the shared Express handler.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return the authenticated account's safe profile information.
export const getProfile = (req, res) => {
    // Exclude the password field from the profile response.
    const user = req.user.toObject();
    // Remove the password property defensively from the response object.
    delete user.password;
    // Send the safe profile data to the client.
    return res.status(200).json({ user });
};

// Update the authenticated account's own profile fields.
export const updateProfile = async (req, res, next) => {
    // Catch validation and persistence errors.
    try {
        // Only allow safe profile fields to be changed by the account owner.
        for (const field of ['name', 'email', 'password']) if (req.body[field] !== undefined) req.user[field] = req.body[field];
        // Save through the model so changed passwords are hashed.
        await req.user.save();
        // Return the updated safe profile fields.
        return res.status(200).json({ message: 'Profile updated.', user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } });
    // Forward errors to the shared Express error middleware.
    } catch (error) {
        // Convert duplicate email errors into a conflict response.
        if (error.code === 11000) return res.status(409).json({ message: 'Email is already registered.' });
        // Forward other errors to centralized handling.
        return next(error);
    }
};

// List active songs with each musician's public name.
export const getSongs = async (req, res, next) => {
    // Catch database and query errors.
    try {
        // Show newest songs first and include the artist display name.
        const songs = await Music.find({ status: 'active' }).populate('artist', 'name').sort({ createdAt: -1 });
        // Return the public catalog.
        return res.status(200).json({ songs });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return one active song and its artist details.
export const getSongById = async (req, res, next) => {
    // Catch malformed identifiers and database errors.
    try {
        // Find the requested active song and populate its musician name.
        const song = await Music.findOne({ _id: req.params.id, status: 'active' }).populate('artist', 'name');
        // Return a clear not-found response when no active song matches.
        if (!song) return res.status(404).json({ message: 'Song not found.' });
        // Return the song and artist details.
        return res.status(200).json({ song });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Record a listener's stream and return the audio URL.
export const streamSong = async (req, res, next) => {
    // Catch invalid IDs and database errors.
    try {
        // Increment the active song's stream total atomically.
        const song = await Music.findOneAndUpdate({ _id: req.params.id, status: 'active' }, { $inc: { streams: 1 } }, { new: true });
        // Report when the requested song does not exist or is suspended.
        if (!song) return res.status(404).json({ message: 'Song not found.' });
        // Save this listener's event independently of the song's global stream counter.
        await ListeningHistory.create({ user: req.user.id, song: song._id });
        // Keep a bounded per-user event log to prevent the personal history collection growing without limit.
        const expiredEvents = await ListeningHistory.find({ user: req.user.id }).sort({ playedAt: -1 }).skip(500).select('_id').lean();
        if (expiredEvents.length) await ListeningHistory.deleteMany({ _id: { $in: expiredEvents.map((event) => event._id) } });
        // Return playback location and the updated stream total.
        return res.status(200).json({ message: 'Stream recorded.', audioUrl: song.audioUrl, streams: song.streams });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return the authenticated listener's newest plays without mixing in global stream totals.
export const getListeningHistory = async (req, res, next) => {
    // Catch database query and population errors.
    try {
        // Load a bounded recent history and include the current track and artist details.
        const events = await ListeningHistory.find({ user: req.user.id }).sort({ playedAt: -1 }).limit(100).populate({ path: 'song', populate: { path: 'artist', select: 'name artistImageUrl' } }).lean();
        // Omit entries whose song was deleted and return the remaining personal plays.
        return res.status(200).json({ history: events.filter((event) => event.song) });
    // Forward errors to the shared handler.
    } catch (error) {
        // Continue centralized Express error handling.
        return next(error);
    }
};

// Let listeners and musicians report a song, album, artist, or account for review.
export const submitModerationReport = async (req, res, next) => {
    // Catch invalid input and database lookup errors.
    try {
        // Accept only supported report target types and require a valid database identifier.
        const { targetType, targetId, reason, details = '' } = req.body;
        if (!['song', 'album', 'artist', 'account'].includes(targetType) || !mongoose.Types.ObjectId.isValid(targetId)) return res.status(400).json({ message: 'Choose a valid item to report.' });
        // Reject missing or oversized report reasons.
        if (typeof reason !== 'string' || !reason.trim() || reason.length > 100 || typeof details !== 'string' || details.length > 1000) return res.status(400).json({ message: 'Provide a reason and keep report details under 1,000 characters.' });
        // Find the target and preserve a human-readable label with the report.
        let target;
        if (targetType === 'song') target = await Music.findOne({ _id: targetId, status: 'active' }).select('title');
        if (targetType === 'album') target = await Album.findOne({ _id: targetId, status: 'active' }).select('title');
        if (targetType === 'artist') target = await User.findOne({ _id: targetId, role: 'musician', status: 'active' }).select('name');
        if (targetType === 'account') target = await User.findOne({ _id: targetId, status: 'active' }).select('name');
        // Do not accept reports for missing, deleted, or suspended content.
        if (!target) return res.status(404).json({ message: 'The item you selected is unavailable.' });
        // Save the report for administrators without exposing it to other users.
        const report = await ModerationReport.create({ targetType, targetId: String(target._id), targetLabel: target.title || target.name, reportedBy: req.user.id, reason: reason.trim(), details: details.trim() });
        // Confirm that the report has entered the moderation queue.
        return res.status(201).json({ message: 'Report submitted for review.', report: { id: report.id, status: report.status } });
    // Forward errors to the shared handler.
    } catch (error) {
        // Continue centralized Express error handling.
        return next(error);
    }
};

// Return stream totals across active songs to signed-in listeners.
export const getStreamTotals = async (req, res, next) => {
    // Catch query and aggregation errors.
    try {
        // Musicians see streams for their own active catalog; listeners see platform-wide totals.
        const filter = req.user.role === 'musician' ? { status: 'active', artist: req.user.id } : { status: 'active' };
        // Load the appropriate stream list and populate musician names.
        const songs = await Music.find(filter).select('title artist streams').populate('artist', 'name').sort({ streams: -1 });
        // Sum every song's stream count for the overall total.
        const totalStreams = songs.reduce((total, song) => total + song.streams, 0);
        // Return song-level and overall stream totals.
        return res.status(200).json({ songs, totalStreams, scope: req.user.role === 'musician' ? 'catalog' : 'platform' });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};
