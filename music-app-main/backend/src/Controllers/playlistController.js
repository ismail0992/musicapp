// Import the playlist model for listener-owned collections.
import Playlist from '../models/playlistModel.js';
// Import the song model to validate playlist additions.
import Music from '../models/musicModel.js';

// Populate tracks and artist names for playlist responses.
const playlistQuery = (query) => query.populate({ path: 'songs', populate: { path: 'artist', select: 'name' } });

// Return platform-featured playlists for the public discovery page.
export const getFeaturedPlaylists = async (req, res, next) => {
    // Catch database lookup errors.
    try {
        // Find the featured Top 50 playlist so its saved rank order can be refreshed.
        const top50 = await Playlist.findOne({ isFeatured: true, name: 'Top 50' });
        // Recalculate the chart from current active-song stream counts when it exists.
        if (top50) {
            // Select the fifty highest-streamed active songs with stable tie breakers.
            const rankedSongs = await Music.find({ status: 'active' }).sort({ streams: -1, createdAt: -1, _id: 1 }).limit(50).select('_id');
            // Save the ranking order so the tracklist and playlist data stay aligned.
            await Playlist.updateOne({ _id: top50._id }, { $set: { songs: rankedSongs.map((song) => song._id) } });
        }
        // Load all featured playlists and their populated track lists.
        const playlists = await playlistQuery(Playlist.find({ isFeatured: true }));
        // Keep the platform's discovery order stable across requests.
        const featuredOrder = ['Top 50', 'For You', 'Afrobeat Mix'];
        // Place the flagship chart first, followed by general and genre playlists.
        playlists.sort((first, second) => {
            // Find each playlist's preferred order or place custom playlists after the built-ins.
            const firstOrder = featuredOrder.indexOf(first.name);
            const secondOrder = featuredOrder.indexOf(second.name);
            // Compare their configured positions, using the end as the custom-list fallback.
            return (firstOrder < 0 ? featuredOrder.length : firstOrder) - (secondOrder < 0 ? featuredOrder.length : secondOrder);
        });
        // Return featured playlists and their populated tracks.
        return res.status(200).json({ playlists });
    // Forward database errors to the shared handler.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Return all playlists owned by the authenticated listener.
export const getMyPlaylists = async (req, res, next) => {
    // Catch database lookup errors.
    try {
        // Find the current user's playlists and populate their tracks.
        const playlists = await playlistQuery(Playlist.find({ owner: req.user.id }).sort({ updatedAt: -1 }));
        // Return the user's playlist library.
        return res.status(200).json({ playlists });
    // Forward database errors to the shared handler.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Create a playlist for the authenticated listener.
export const createPlaylist = async (req, res, next) => {
    // Catch validation and persistence errors.
    try {
        // Require a visible playlist name.
        if (!String(req.body.name || '').trim()) return res.status(400).json({ message: 'Playlist name is required.' });
        // Create an empty playlist owned by the current account.
        const playlist = await Playlist.create({ owner: req.user.id, name: req.body.name, description: req.body.description || '' });
        // Return the new playlist document.
        return res.status(201).json({ message: 'Playlist created.', playlist });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Update the title or description of a playlist owned by the user.
export const updatePlaylist = async (req, res, next) => {
    // Catch validation and database errors.
    try {
        // Prepare an allowlisted playlist update.
        const updates = {};
        // Accept a new title when supplied.
        if (req.body.name !== undefined) updates.name = req.body.name;
        // Accept a new description when supplied.
        if (req.body.description !== undefined) updates.description = req.body.description;
        // Update only the playlist owned by this account.
        const playlist = await playlistQuery(Playlist.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, updates, { new: true, runValidators: true }));
        // Return not found when the playlist is missing or belongs to someone else.
        if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });
        // Return the updated playlist document.
        return res.status(200).json({ message: 'Playlist updated.', playlist });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Delete a playlist owned by the authenticated user.
export const deletePlaylist = async (req, res, next) => {
    // Catch malformed identifiers and database errors.
    try {
        // Delete only the playlist owned by this account.
        const playlist = await Playlist.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
        // Return not found when the playlist is missing or belongs to someone else.
        if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });
        // Confirm the playlist was removed.
        return res.status(200).json({ message: 'Playlist deleted.' });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Add an active song to one of the user's playlists.
export const addSongToPlaylist = async (req, res, next) => {
    // Catch malformed identifiers and database errors.
    try {
        // Require a song identifier in the request body.
        if (!req.body.songId) return res.status(400).json({ message: 'Song ID is required.' });
        // Confirm that the requested song is active and available.
        const song = await Music.findOne({ _id: req.body.songId, status: 'active' });
        // Return not found for deleted or suspended tracks.
        if (!song) return res.status(404).json({ message: 'Song not found.' });
        // Add the song only to a playlist owned by the current account.
        const playlist = await playlistQuery(Playlist.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, { $addToSet: { songs: song._id } }, { new: true }));
        // Return not found when the playlist is missing or not owned by the user.
        if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });
        // Return the playlist with its new track list.
        return res.status(200).json({ message: 'Song added to playlist.', playlist });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};

// Remove a song from one of the user's playlists.
export const removeSongFromPlaylist = async (req, res, next) => {
    // Catch malformed identifiers and database errors.
    try {
        // Pull the song only from a playlist owned by the current account.
        const playlist = await playlistQuery(Playlist.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, { $pull: { songs: req.params.songId } }, { new: true }));
        // Return not found when the playlist is missing or not owned by the user.
        if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });
        // Return the updated playlist.
        return res.status(200).json({ message: 'Song removed from playlist.', playlist });
    // Forward errors to centralized handling.
    } catch (error) {
        // Continue Express error handling.
        return next(error);
    }
};
