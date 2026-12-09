// Load the backend environment before opening the music database.
import 'dotenv/config';
// Import the shared MongoDB connection setup.
import connectDB from '../src/config/connect.js';
// Import the music collection that stores track cover links.
import Music from '../src/models/musicModel.js';
// Register the referenced user model before populating artist names.
import '../src/models/userModel.js';
// Import Mongoose so the script can close its database connection.
import mongoose from 'mongoose';

// Normalize titles so file-name punctuation does not prevent a match.
const normalize = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Store only verified official Apple Music artwork URLs, resized to square images.
const covers = {
    // Use the Time and Space album art for its Olamide tracks.
    'olamide|jogor': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/11/b6/c5/11b6c531-93fa-5a3c-0a7c-cb027b090b32/199316822236_cover.jpg/1000x1000bb.jpg',
    // Use the Time and Space album art for its Olamide tracks.
    'olamide|jaiye': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/11/b6/c5/11b6c531-93fa-5a3c-0a7c-cb027b090b32/199316822236_cover.jpg/1000x1000bb.jpg',
    // Use the Time and Space album art for its Olamide tracks.
    'olamide|ring': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/11/b6/c5/11b6c531-93fa-5a3c-0a7c-cb027b090b32/199316822236_cover.jpg/1000x1000bb.jpg',
    // Use the Olamidé album art for its Olamide tracks.
    'olamide|olamide billionaires club': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ba/6d/fb/ba6dfb0f-3eb5-d02a-79f6-6a4483231e13/199316074352_cover.jpg/1000x1000bb.jpg',
    // Use the Olamidé album art for its Olamide tracks.
    'olamide|olamide 99': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ba/6d/fb/ba6dfb0f-3eb5-d02a-79f6-6a4483231e13/199316074352_cover.jpg/1000x1000bb.jpg',
    // Use the Still In Charge EP art for these BNXN tracks.
    'bnxn|if you like': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/43/1e/e4/431ee49c-8254-9889-c1cd-880a53e2f564/199316710809_cover.jpg/1000x1000bb.jpg',
    // Use the Still In Charge EP art for these BNXN tracks.
    'bnxn|deliberate work': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/43/1e/e4/431ee49c-8254-9889-c1cd-880a53e2f564/199316710809_cover.jpg/1000x1000bb.jpg',
    // Use the CAPTAIN album art for its BNXN tracks.
    'bnxn|bnxn in jesus name': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/19/5f/70/195f709f-ada5-2cfd-14a0-925b548c1a84/199316032659_cover.jpg/1000x1000bb.jpg',
    // Use the CAPTAIN album art for its BNXN tracks.
    'bnxn|ashimolowo': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/19/5f/70/195f709f-ada5-2cfd-14a0-925b548c1a84/199316032659_cover.jpg/1000x1000bb.jpg',
    // Use the single's own cover art for BNXN and Sarz.
    'bnxn|back outside feat sarz': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b1/01/2f/b1012fc6-2d02-67a6-c102-5adc145747a7/199316555752_cover.jpg/1000x1000bb.jpg',
    // Use Mavo's official Find My Babe cover for the matching catalog file.
    'mavo|find my baby': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/dc/87/d7/dc87d72d-9670-8ea8-62de-b9b84ecf5589/885288471526.jpg/1000x1000bb.jpg',
    // Use the Goyard single's own cover art.
    'mavo|goyard': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/0d/84/39/0d8439ce-00eb-abcd-bca0-f7eeccbceb5f/885288647327.jpg/1000x1000bb.jpg',
    // Use the Business album art for these Mavo tracks.
    'mavo|slow': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ba/21/ab/ba21ab1b-bbe7-873e-b69d-67241bab59fa/820233969222.jpg/1000x1000bb.jpg',
    // Use the Business album art for these Mavo tracks.
    'mavo|superwoman': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ba/21/ab/ba21ab1b-bbe7-873e-b69d-67241bab59fa/820233969222.jpg/1000x1000bb.jpg',
    // Use Rema's standalone Bounce single cover art.
    'rema|bounce': 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/eb/77/3a/eb773ae7-922f-e8d9-b2db-bc933a3dfc72/21UMGIM12367.rgb.jpg/1000x1000bb.jpg',
    // Use the E-Mortal Boy album art for these Rema tracks.
    'rema|velvet': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/f1/d1/4c/f1d14c12-278f-5613-f9e2-82ab14c4d837/ticket.autyeqvi.jpg/1000x1000bb.jpg',
    // Use the E-Mortal Boy album art for these Rema tracks.
    'rema|oh no': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/f1/d1/4c/f1d14c12-278f-5613-f9e2-82ab14c4d837/ticket.autyeqvi.jpg/1000x1000bb.jpg',
    // Use the E-Mortal Boy album art for these Rema tracks.
    'rema|tea': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/f1/d1/4c/f1d14c12-278f-5613-f9e2-82ab14c4d837/ticket.autyeqvi.jpg/1000x1000bb.jpg',
    // Use Zaylevelten's official single cover for Go Again.
    'zaylevelten|go again': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/2a/7d/55/2a7d55cb-3c58-a1b9-1957-8416d5e609ad/075679573179.jpg/1000x1000bb.jpg',
    // Use Zaylevelten's official B4SAVEME EP cover for SuperMega.
    'zaylevelten|super mega': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/6b/79/8e/6b798e10-021b-49bc-5c95-03a9f82e5641/75679565457.jpg/1000x1000bb.jpg',
    // Use Zaylevelten's official single cover for Guap Up.
    'zaylevelten|guap up': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/09/23/e7/0923e783-1de8-f1ce-d07a-3abe9c384474/711641264927.jpg/1000x1000bb.jpg',
    // Use Zaylevelten's official single cover for Muzz.
    'zaylevelten|muzz': 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/f5/f8/28/f5f82837-2bb8-2889-d091-1260b9136d6a/5026854646299.jpg/1000x1000bb.jpg',
    // Use Zaylevelten's official single cover for Tease Me.
    'zaylevelten|tease me': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/6b/80/ab/6b80ab96-2dea-280e-63ab-e869183728c9/75679556073.jpg/1000x1000bb.jpg',
    // Use the official Famous Pluto and Zaylevelten single art for Chose Me.
    'zaylevelten|chose me': 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/cc/40/04/cc4004e7-0f3f-2695-1e05-b00087c578e9/0.jpg/1000x1000bb.jpg'
};

// Connect to the configured database and patch only missing cover values.
await connectDB();
// Keep a report of changed tracks and unmatched known artist tracks.
const updated = [];
// Read all songs without covers and their credited artist names.
const songs = await Music.find({ $or: [{ coverUrl: '' }, { coverUrl: null }, { coverUrl: { $exists: false } }] }).populate('artist', 'name');
// Set artwork only when both artist and title match a verified release entry.
for (const song of songs) {
    // Build the exact artist-title key used by the verified cover map.
    const key = `${normalize(song.artist?.name || '')}|${normalize(song.title || '')}`;
    // Skip tracks whose official artwork could not be matched confidently.
    if (!covers[key]) continue;
    // Save the matching square Apple Music artwork URL.
    song.coverUrl = covers[key];
    // Persist this song's cover link in the catalog.
    await song.save();
    // Keep the changed title and artist for a concise audit summary.
    updated.push(`${song.artist.name}: ${song.title}`);
}
// Print only the number and names of changed catalog tracks.
console.log(JSON.stringify({ updatedCount: updated.length, updated }));
// Close MongoDB cleanly after the updates complete.
await mongoose.disconnect();
