// Import Express to define user-facing routes.
import express from 'express';
// Import authentication and role middleware.
import { authenticateToken, authorizeRoles } from '../middleware/authMiddleware.js';
// Import account profile and public music handlers.
import { getProfile, updateProfile, getSongs, getSongById, streamSong, getStreamTotals, getListeningHistory, submitModerationReport, getLikedSongs, toggleLikedSong } from '../Controllers/userController.js';
// Import the protected download handler.
import { downloadSong } from '../Controllers/musicController.js';
// Import public album catalog handlers.
import { getPublicAlbums, getPublicAlbum } from '../Controllers/albumController.js';
// Import personal playlist handlers.
import { getFeaturedPlaylists, getMyPlaylists, createPlaylist, updatePlaylist, deletePlaylist, addSongToPlaylist, removeSongFromPlaylist } from '../Controllers/playlistController.js';
// Import public artist discovery and authenticated follow/profile handlers.
import { searchArtists, getArtistCatalog, getFollowedArtists, toggleArtistFollow, getMyArtistProfile, updateMyArtistProfile } from '../Controllers/artistController.js';
// Import image upload handling for musician profile photos and banners.
import { uploadArtistImages } from '../middleware/uploadMiddleware.js';

// Create a router for profiles, browsing, streams, and downloads.
const router = express.Router();
// Search active musician profiles without requiring authentication.
router.get('/artists', searchArtists);
// Return an active musician's full public catalog.
router.get('/artists/:id', getArtistCatalog);
// Return followed artists for a signed-in listener or musician.
router.get('/following', authenticateToken, authorizeRoles('user', 'musician'), getFollowedArtists);
// Follow or unfollow one artist from the personal library.
router.post('/following/:artistId', authenticateToken, authorizeRoles('user', 'musician'), toggleArtistFollow);
// Return the current musician's editable artist profile.
router.get('/artist-profile', authenticateToken, authorizeRoles('musician'), getMyArtistProfile);
// Save the public artist biography and optional profile/banner images.
router.put('/artist-profile', authenticateToken, authorizeRoles('musician'), uploadArtistImages.fields([{ name: 'image', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), updateMyArtistProfile);
// Return the current account's profile.
router.get('/profile', authenticateToken, getProfile);
// Update safe profile fields for the current account.
router.put('/profile', authenticateToken, updateProfile);
// Return the authenticated user's liked catalog.
router.get('/likes', authenticateToken, authorizeRoles('user', 'musician'), getLikedSongs);
// Toggle a song in or out of the authenticated user's liked catalog.
router.post('/likes/:songId', authenticateToken, authorizeRoles('user', 'musician'), toggleLikedSong);
// Browse active albums and their track listings publicly.
router.get('/albums', getPublicAlbums);
// View one public album and its tracks.
router.get('/albums/:id', getPublicAlbum);
// List playlists owned by the signed-in listener or musician.
router.get('/playlists', authenticateToken, authorizeRoles('user', 'musician'), getMyPlaylists);
// List editorial playlists that all visitors can discover.
router.get('/featured-playlists', getFeaturedPlaylists);
// Create a playlist owned by the signed-in listener or musician.
router.post('/playlists', authenticateToken, authorizeRoles('user', 'musician'), createPlaylist);
// Rename or edit the description of one of the user's playlists.
router.patch('/playlists/:id', authenticateToken, authorizeRoles('user', 'musician'), updatePlaylist);
// Delete one of the user's playlists.
router.delete('/playlists/:id', authenticateToken, authorizeRoles('user', 'musician'), deletePlaylist);
// Add a catalog song to one of the user's playlists.
router.post('/playlists/:id/songs', authenticateToken, authorizeRoles('user', 'musician'), addSongToPlaylist);
// Remove a song from one of the user's playlists.
router.delete('/playlists/:id/songs/:songId', authenticateToken, authorizeRoles('user', 'musician'), removeSongFromPlaylist);
// Return stream totals before the parameterized song route.
router.get('/songs/streams', authenticateToken, authorizeRoles('user', 'musician'), getStreamTotals);
// Return only the authenticated listener's recent song plays.
router.get('/listening-history', authenticateToken, authorizeRoles('user', 'musician'), getListeningHistory);
// Submit a catalog or account item for administrator review.
router.post('/reports', authenticateToken, authorizeRoles('user', 'musician'), submitModerationReport);
// Browse the active music catalog without requiring login.
router.get('/songs', getSongs);
// Return an individual active song and its artist.
router.get('/songs/:id', getSongById);
// Record a stream for signed-in users and musicians.
router.post('/songs/:id/stream', authenticateToken, authorizeRoles('user', 'musician'), streamSong);
// Download an active song for signed-in users and musicians.
router.get('/songs/:id/download', authenticateToken, authorizeRoles('user', 'musician'), downloadSong);
// Export the router for mounting by the application.
export default router;
