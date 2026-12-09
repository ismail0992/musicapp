// Load the single backend environment file before opening the database.
import 'dotenv/config';
// Import Mongoose so the script can close its database connection cleanly.
import mongoose from 'mongoose';
// Import the account model to find the existing demo musician.
import User from '../src/models/userModel.js';
// Import the track model to label demo songs and rank the chart.
import Music from '../src/models/musicModel.js';
// Import the playlist model to create or refresh the featured Top 50.
import Playlist from '../src/models/playlistModel.js';
// Import the shared database connection helper.
import connectDB from '../src/config/connect.js';

// Connect to the configured MongoDB database.
await connectDB();

// Find the musician account that owns the imported CC0 demo catalog.
const demoArtist = await User.findOne({ email: 'demo-artist@santan.test', role: 'musician' });
// Stop instead of assigning the editorial playlist to an unrelated account.
if (!demoArtist) throw new Error('The Demo Artist musician account was not found.');
// Find the existing administrator account that owns Santan's editorial playlists.
const santanAdmin = await User.findOne({ role: 'admin' });
// Stop rather than making platform playlists belong to the demo musician.
if (!santanAdmin) throw new Error('An admin account was not found for Santan playlists.');

// Define the CC0 lo-fi albums and the genre label they should receive.
const loFiAlbums = ['Public Domain Lofi', 'Lo-fi And Chill'];
// Update only unlabeled tracks in the imported demo musician catalog.
const loFiResult = await Music.updateMany({ artist: demoArtist._id, creatorName: 'HoliznaCC0', license: 'CC0 1.0', album: { $in: loFiAlbums }, genre: { $in: ['', null] } }, { $set: { genre: 'Lo-fi' } });
// Update the background-score release with its instrumental genre.
const instrumentalResult = await Music.updateMany({ artist: demoArtist._id, creatorName: 'HoliznaCC0', license: 'CC0 1.0', album: 'Background Music', genre: { $in: ['', null] } }, { $set: { genre: 'Instrumental' } });

// Select the 50 active catalog tracks with the highest stream counts.
const topSongs = await Music.find({ status: 'active' }).sort({ streams: -1, createdAt: -1, _id: 1 }).limit(50).select('_id coverUrl');
// Refuse to publish an incomplete chart if the catalog has fewer than 50 active songs.
if (topSongs.length < 50) throw new Error(`Only ${topSongs.length} active songs are available; 50 are required.`);

// Remove the Top 50 playlist this migration previously created under Demo Artist.
await Playlist.deleteMany({ owner: demoArtist._id, name: 'Top 50', isFeatured: true });
// Create or refresh the featured playlist under the Santan admin account.
const top50 = await Playlist.findOneAndUpdate(
    { owner: santanAdmin._id, name: 'Top 50' },
    { $set: { description: 'The 50 most played active songs on Santan, ranked by stream count.', curatorName: 'Santan', coverUrl: topSongs[0].coverUrl || '', songs: topSongs.map((song) => song._id), isFeatured: true } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
);

// Select a recent mix for the general Santan For You playlist.
const forYouSongs = await Music.find({ status: 'active' }).sort({ createdAt: -1, _id: 1 }).limit(20).select('_id coverUrl');
// Create or refresh the public For You playlist owned by the Santan admin.
await Playlist.findOneAndUpdate(
    { owner: santanAdmin._id, name: 'For You' },
    { $set: { description: 'A fresh selection of recent music from Santan.', curatorName: 'Santan', coverUrl: forYouSongs[0]?.coverUrl || '', songs: forYouSongs.map((song) => song._id), isFeatured: true } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
);

// Select active tracks explicitly tagged as Afrobeat for the genre playlist.
const afrobeatSongs = await Music.find({ status: 'active', genre: /^afrobeats?$/i }).sort({ streams: -1, createdAt: -1, _id: 1 }).limit(50).select('_id coverUrl');
// Create or refresh the public Afrobeat Mix owned by the Santan admin.
await Playlist.findOneAndUpdate(
    { owner: santanAdmin._id, name: 'Afrobeat Mix' },
    { $set: { description: 'Afrobeat songs selected by Santan.', curatorName: 'Santan', coverUrl: afrobeatSongs[0]?.coverUrl || '', songs: afrobeatSongs.map((song) => song._id), isFeatured: true } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
);

// Print only the migration totals and playlist ID for a concise run result.
console.log(JSON.stringify({ loFiGenresAdded: loFiResult.modifiedCount, instrumentalGenresAdded: instrumentalResult.modifiedCount, playlist: top50.name, rankedSongs: topSongs.length, playlistId: top50._id.toString() }));
// Close the connection after the database changes finish.
await mongoose.disconnect();
