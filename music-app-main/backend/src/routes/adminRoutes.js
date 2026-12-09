// Import Express to define administrator routes.
import express from 'express';
// Import authentication and administrator role checks.
import { authenticateToken, authorizeRoles } from '../middleware/authMiddleware.js';
// Import account, song, and service statistics handlers.
import { getStats, getAllUsers, getAllSongs, getAllAlbums, getAdminActivity, updateReportStatus, editAlbumStatus, editUser, deleteUser, editSongStatus, deleteSong } from '../Controllers/adminController.js';

// Create a router for administrator-only management endpoints.
const router = express.Router();
// Require an active administrator account for every route in this router.
router.use(authenticateToken, authorizeRoles('admin'));
// Return total songs, accounts, and streams for the dashboard.
router.get('/stats', getStats);
// List accounts for administrative management.
router.get('/users', getAllUsers);
// List all songs, including suspended songs, for administrators.
router.get('/songs', getAllSongs);
// List all albums and release statuses for administrators.
router.get('/albums', getAllAlbums);
// Return reports and the administrator audit trail.
router.get('/activity', getAdminActivity);
// Update the review state for one moderation report.
router.patch('/reports/:id', updateReportStatus);
// Suspend or restore an album in the public catalog.
router.patch('/albums/:id', editAlbumStatus);
// Change a user's role or account status.
router.patch('/users/:id', editUser);
// Delete a user and any catalog they own.
router.delete('/users/:id', deleteUser);
// Suspend or restore a song.
router.patch('/songs/:id', editSongStatus);
// Permanently delete a song and its audio file.
router.delete('/songs/:id', deleteSong);
// Export the router for mounting by the application.
export default router;
