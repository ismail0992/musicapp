// Import Express to define musician album endpoints.
import express from 'express';
// Import authentication and musician role checks.
import { authenticateToken, authorizeRoles } from '../middleware/authMiddleware.js';
// Import album operations and album cover upload middleware.
import { getMyAlbums, createAlbum, updateAlbum, deleteAlbum, addSongToAlbum, removeSongFromAlbum, uploadCover } from '../Controllers/albumController.js';

// Create a router for musician-owned albums.
const router = express.Router();
// Require a signed-in musician for every album management endpoint.
router.use(authenticateToken, authorizeRoles('musician'));
// List the musician's albums with their tracks.
router.get('/', getMyAlbums);
// Create an album and optionally upload a cover image in the cover field.
router.post('/', uploadCover.single('cover'), createAlbum);
// Add one of the musician's songs to an album.
router.post('/:id/songs', addSongToAlbum);
// Remove a song from an album while keeping it in the catalog.
router.delete('/:id/songs/:songId', removeSongFromAlbum);
// Update album title, description, or cover image.
router.put('/:id', uploadCover.single('cover'), updateAlbum);
// Delete an album while keeping its tracks as standalone songs.
router.delete('/:id', deleteAlbum);
// Export album routes for application mounting.
export default router;
