// Import Express to define musician catalog routes.
import express from 'express';
// Import authentication and musician role checks.
import { authenticateToken, authorizeRoles } from '../middleware/authMiddleware.js';
// Import catalog handlers and audio upload middleware.
import { createSong, getMySongs, updateSong, deleteSong, uploadSongMedia } from '../Controllers/musicController.js';

// Create a router for musician song management.
const router = express.Router();
// Require an active musician account for all catalog endpoints.
router.use(authenticateToken, authorizeRoles('musician'));
// List the musician's catalog and stream totals.
router.get('/my-songs', getMySongs);
// Upload a track with multipart audio and metadata including a cover URL.
router.post('/', uploadSongMedia.single('audio'), createSong);
// Update song metadata and its public cover URL.
router.put('/:id', updateSong);
// Delete a song and its uploaded file from the catalog.
router.delete('/:id', deleteSong);
// Export the router for mounting by the application.
export default router;
