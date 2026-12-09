// Load the single backend environment file before reading Cloudinary or MongoDB settings.
import 'dotenv/config';
// Import filesystem helpers for temporary audio files and safe cleanup.
import fs from 'fs';
// Import path helpers for temporary audio file names and upload locations.
import path from 'path';
// Import Mongoose so the script can connect to the existing catalog database.
import mongoose from 'mongoose';
// Import the shared database connection function.
import connectDB from '../src/config/connect.js';
// Import the musician account model for assigning the demo catalog.
import User from '../src/models/userModel.js';
// Import the song model for storing the licensed track catalog.
import Music from '../src/models/musicModel.js';
// Import the album model for grouping the FMA releases in the artist catalog.
import Album from '../src/models/albumModel.js';
// Import the shared upload directory for safe temporary-file cleanup.
import { uploadDirectory } from '../src/middleware/uploadMiddleware.js';
// Import Cloudinary upload and deletion helpers for hosted audio storage.
import { cloudinaryConfigured, uploadToCloudinary, deleteCloudinaryAsset } from '../src/config/cloudinary.js';

// Identify selected HoliznaCC0 releases whose FMA pages state CC0 1.0.
const fmaAlbumSlugs = ['public-domain-lofi', 'lo-fi-and-chill', 'background-music', 'music-from-the-vault', 'only-in-the-milky-way-part-1', 'left-overs', 'chiptunes', 'rock-montage', 'the-beautiful-brain-of-a-robot', 'bassic'];
// Set the desired total number of song records across the entire app.
const desiredCatalogSize = 100;
// Set the exact demo account created for these CC0 source tracks.
const demoArtistEmail = 'demo-artist@santan.test';
// Store the public CC0 1.0 legal text URL for every imported track.
const cc0LicenseUrl = 'https://creativecommons.org/publicdomain/zero/1.0/';
// Assign a broad genre based on the curated release category used by the importer.
const genreForAlbum = (albumTitle) => albumTitle === 'Background Music' ? 'Instrumental' : 'Lo-fi';
// Delay requests slightly so the FMA host receives a modest request rate.
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
// Convert the backslash escapes used in the FMA HTML attribute back to JSON.
const decodeTrackJson = (value) => value.replaceAll(String.fromCharCode(92) + String.fromCharCode(34), String.fromCharCode(34)).replaceAll(String.fromCharCode(92) + '/', '/');

// Fetch the curated CC0 release pages and collect unique track download records.
const getFmaTracks = async () => {
    // Store unique track records by the stable FMA track identifier.
    const tracksById = new Map();
    // Use the single quote character to read the FMA data attribute safely.
    const singleQuote = String.fromCharCode(39);
    // Visit selected release pages one at a time to avoid stressing FMA.
    for (const albumSlug of fmaAlbumSlugs) {
        // Build the official FMA album page URL for the selected artist.
        const albumUrl = `https://freemusicarchive.org/index.php/music/holiznacc0/${albumSlug}`;
        // Fetch the artist's public release page.
        const response = await fetch(albumUrl);
        // Skip pages that cannot be reached and report the affected release.
        if (!response.ok) { console.warn(`Skipped unavailable FMA release: ${albumSlug} (${response.status}).`); continue; }
        // Read the album page markup for its declared license and track records.
        const html = await response.text();
        // Accept only pages that explicitly state the CC0 1.0 license.
        if (!html.includes('CC0 1.0 Universal')) { console.warn(`Skipped FMA release without a CC0 notice: ${albumSlug}.`); continue; }
        // Split out the FMA track metadata attributes from the album page.
        const trackAttributes = html.split(`data-track-info=${singleQuote}`).slice(1).map((part) => part.slice(0, part.indexOf(singleQuote)));
        // Read the album artwork URL published with the FMA release.
        const imageMarkup = html.split('<img').slice(1).map((part) => part.slice(0, part.indexOf('>'))).find((image) => image.includes('type=album')) || '';
        // Extract and decode the first album artwork link from that markup.
        const coverUrl = imageMarkup.match(/src="([^"]+)"/i)?.[1]?.replaceAll('&amp;', '&') || '';
        // Parse each track's title, credited creator, source page, and audio URL.
        const releaseTracks = trackAttributes.map((attribute) => {
            // Decode the escaped JSON stored in the HTML data attribute.
            const decoded = decodeTrackJson(attribute);
            // Convert valid track metadata into a JavaScript object.
            try { return JSON.parse(decoded); } catch { return null; }
        }).filter((track) => track?.id && track?.title && track?.fileUrl && track?.url && track.artistName === 'HoliznaCC0');
        // Add each FMA track once while retaining its source album cover.
        for (const track of releaseTracks) if (!tracksById.has(track.id)) tracksById.set(track.id, { ...track, albumPage: albumUrl, coverUrl });
        // Pause briefly between FMA album requests.
        await pause(350);
    }
    // Return the deduplicated list in the order its albums were selected.
    return [...tracksById.values()];
};

// Download one FMA audio file and store it as a Cloudinary video resource.
const uploadFmaAudio = async (track, temporaryDirectory) => {
    // Create a stable, local temporary filename from the FMA track identifier.
    const localPath = path.join(temporaryDirectory, `${track.id}.mp3`);
    // Download the track file from the direct FMA media URL.
    const response = await fetch(track.fileUrl, { headers: { referer: track.url } });
    // Stop this import when FMA does not return the audio file successfully.
    if (!response.ok) throw new Error(`FMA audio download failed (${response.status}) for ${track.title}.`);
    // Read the source audio into a buffer before writing the temporary file.
    const audio = Buffer.from(await response.arrayBuffer());
    // Reject empty or implausibly short responses instead of saving broken audio.
    if (audio.byteLength < 10_000) throw new Error(`FMA returned an invalid audio file for ${track.title}.`);
    // Save the downloaded audio only for the duration of its Cloudinary upload.
    await fs.promises.writeFile(localPath, audio);
    // Upload the temporary audio to the configured Santan Cloudinary folder.
    const uploaded = await uploadToCloudinary({ path: localPath, originalname: track.fileName || `${track.title}.mp3`, mimetype: 'audio/mpeg' }, { folder: 'santan/audio/demo', resourceType: 'video' });
    // Return the secure Cloudinary URL and asset ID for the song document.
    return { ...uploaded, localPath };
};

// Import enough unique licensed tracks to make the whole database total 100.
const importDemoCatalog = async () => {
    // Require Cloudinary so the FMA server is not hotlinked for app playback.
    if (!cloudinaryConfigured()) throw new Error('Cloudinary settings are required before importing the demo audio.');
    // Load MongoDB before reading the musician and catalog documents.
    await connectDB();
    // Create a temporary directory without touching unrelated local test uploads.
    const temporaryDirectory = path.join(uploadDirectory, 'fma-import');
    // Make sure the temporary import directory exists before downloading media.
    await fs.promises.mkdir(temporaryDirectory, { recursive: true });
    // Always close MongoDB after the import finishes or fails.
    try {
        // Find the dedicated Demo Artist account created for this catalog.
        const demoArtist = await User.findOne({ email: demoArtistEmail, role: 'musician', status: 'active' });
        // Stop if the demo profile is not available to own these releases.
        if (!demoArtist) throw new Error('Demo Artist account was not found.');
        // Count every current song so the final database total is exactly 100.
        const startingCount = await Music.countDocuments();
        // Return without changes if the catalog already reached the requested total.
        if (startingCount >= desiredCatalogSize) { console.log(JSON.stringify({ imported: 0, totalSongs: startingCount })); return; }
        // Calculate how many additional tracks are needed to reach 100.
        const needed = desiredCatalogSize - startingCount;
        // Load unique CC0 tracks from the official selected FMA release pages.
        const candidates = await getFmaTracks();
        // Stop if the selected releases cannot supply enough unique song files.
        if (candidates.length < needed) throw new Error(`Only ${candidates.length} unique CC0 tracks were found; ${needed} are required.`);
        // Read imported source URLs so a stopped run can resume without skipping needed tracks.
        const importedSources = new Set(await Music.distinct('sourceUrl', { sourceUrl: { $in: candidates.map((track) => track.url) } }));
        // Select only tracks not already stored and stop at the exact remaining catalog size.
        const selectedTracks = candidates.filter((track) => !importedSources.has(track.url)).slice(0, needed);
        // Stop if the remaining unique source tracks are insufficient to reach the target.
        if (selectedTracks.length < needed) throw new Error(`Only ${selectedTracks.length} unimported tracks remain; ${needed} are required.`);
        // Track albums created or reused for the selected FMA releases.
        const albumCache = new Map();
        // Prepare album records before parallel song imports begin.
        for (const track of selectedTracks) {
            // Reuse an album already prepared for another selected song.
            if (albumCache.has(track.albumTitle)) continue;
            // Reuse an existing Demo Artist album with the same release title.
            let album = await Album.findOne({ artist: demoArtist._id, title: track.albumTitle });
            // Create the album record on first use and attach the FMA artwork.
            if (!album) album = await Album.create({ artist: demoArtist._id, title: track.albumTitle, description: `CC0 demo release by ${track.artistName}, sourced from Free Music Archive.`, coverUrl: track.coverUrl, songs: [] });
            // Cache this album document for every song from the release.
            albumCache.set(track.albumTitle, album);
        }
        // Count successfully imported tracks for the final summary.
        let imported = 0;
        // Preserve the first failure and report it after all active uploads settle.
        let firstError = null;
        // Share a cursor among workers to assign each selected track exactly once.
        let nextTrackIndex = 0;
        // Import tracks with a small concurrency limit to speed up the remote transfers.
        const importWorker = async () => {
            // Keep this worker active while unassigned tracks remain.
            while (true) {
                // Claim the next track index without awaiting between cursor operations.
                const trackIndex = nextTrackIndex++;
                // Stop this worker after every selected track has been claimed.
                if (trackIndex >= selectedTracks.length) return;
                // Read the assigned licensed track and its prepared album.
                const track = selectedTracks[trackIndex];
                // Look up the Demo Artist album associated with this release.
                const album = albumCache.get(track.albumTitle);
                // Keep the uploaded asset metadata available for cleanup on a DB failure.
                let uploaded = null;
                // Upload audio and save its attributed database record.
                try {
                    // Upload the FMA audio to Cloudinary rather than hotlinking FMA playback.
                    uploaded = await uploadFmaAudio(track, temporaryDirectory);
                    // Save audio, cover, creator, license, and source information together.
                    const song = await Music.create({ title: track.title, artist: demoArtist._id, creatorName: track.artistName, album: track.albumTitle, albumId: album._id, genre: genreForAlbum(track.albumTitle), audioUrl: uploaded.url, audioPublicId: uploaded.publicId, originalName: track.fileName || `${track.title}.mp3`, coverUrl: track.coverUrl, license: 'CC0 1.0', licenseUrl: cc0LicenseUrl, sourceUrl: track.url, attribution: `${track.title} by ${track.artistName}. Source: Free Music Archive (${track.url}). License: CC0 1.0 Universal (${cc0LicenseUrl}).` });
                    // Add the new song to its Demo Artist release without overwriting parallel updates.
                    await Album.updateOne({ _id: album._id }, { $addToSet: { songs: song._id } });
                    // Remove the local temporary audio after the Cloudinary document is verified.
                    await fs.promises.unlink(uploaded.localPath);
                    // Count this fully imported track toward the final catalog size.
                    imported += 1;
                    // Report progress without printing credentials or file contents.
                    console.log(`Imported ${imported}/${needed}: ${track.title}`);
                // Remove failed temporary files and Cloudinary assets while preserving the first error.
                } catch (error) {
                    // Keep the first error for the final process result.
                    firstError ||= error;
                    // Delete a Cloudinary object if its song record was not completed.
                    if (uploaded?.publicId) await deleteCloudinaryAsset(uploaded.publicId, 'video').catch(() => {});
                    // Remove a temporary file created for this failed upload if present.
                    if (uploaded?.localPath) await fs.promises.unlink(uploaded.localPath).catch(() => {});
                    // Report which source track failed so the batch can be resumed.
                    console.error(`Failed to import ${track.title}: ${error.message}`);
                }
            }
        };
        // Run at most four audio transfers at once to reduce the total import duration.
        const workers = Array.from({ length: Math.min(4, selectedTracks.length) }, () => importWorker());
        // Wait for every active worker to finish before checking the final database count.
        await Promise.all(workers);
        // Stop with the first recorded error after all workers have completed safely.
        if (firstError) throw firstError;
        // Count stored songs after the completed import batch.
        const finalCount = await Music.countDocuments();
        // Print a compact migration summary for final verification.
        console.log(JSON.stringify({ imported, totalSongs: finalCount, demoArtist: demoArtist.name }));
        // Fail clearly if duplicate or missing tracks prevented the target total.
        if (finalCount !== desiredCatalogSize) throw new Error(`Expected ${desiredCatalogSize} songs after import, found ${finalCount}.`);
    // Release the MongoDB connection after every exit path.
    } finally {
        // Close the shared MongoDB connection cleanly.
        await mongoose.disconnect();
    }
};

// Run the FMA-to-Cloudinary demo catalog import when this script is executed.
await importDemoCatalog();
