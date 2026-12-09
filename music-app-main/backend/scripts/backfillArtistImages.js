// Load the single backend environment file before reading the database URI.
import 'dotenv/config';
// Import Mongoose so the maintenance script can close its database connection.
import mongoose from 'mongoose';
// Import the shared database connection helper.
import connectDB from '../src/config/connect.js';
// Import the account model so artist profile and banner URLs can be saved.
import User from '../src/models/userModel.js';

// Keep verified Deezer artist profile images and release art matched by account name.
const artistImages = {
    // Use Abefe's matching Deezer profile and Industry Chef release art.
    'abefe': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/e09b9be45bf728ae9abda28db05d39f4/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/cd5b951095b4b6adb3015bb1cf9ba563/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/52069652'
    },
    // Use the existing CC0 demo release art for the non-public demo account.
    'demo artist': {
        profile: 'https://freemusicarchive.org/image/?file=album_image%2FnAJbo6y21U5N1GhSA4C8xt7KAhscDBrMPvgGbbbr.jpg&width=400&height=400&type=album',
        banner: 'https://freemusicarchive.org/image/?file=image%2FS591JfbSohKRXA9pLquzCp2wGp7XPpazstgtPVJd.png&width=400&height=400&type=album',
        source: 'https://freemusicarchive.org/music/holiznacc0/'
    },
    // Use Rema's Deezer artist portrait and HEIS release art.
    'rema': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/45262002b65a0bb0157aff134106c72b/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/4891a944de9418f059cabda0c7699160/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/5259966'
    },
    // Use Zaylevelten's matching Deezer artist portrait and release cover.
    'zaylevelten': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/893d18c615a07894b992a878dc9e4f51/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/852bb20b12955ca56f5d2720930604c1/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/244614492'
    },
    // Use BNXN's matching Deezer artist portrait and release cover.
    'bnxn': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/b4e96a5a8b7600eee5ce11f4a9ac7ddc/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/c0bc5156d31fbdfdc199a238476f02ec/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/161314272'
    },
    // Use Davido's matching Deezer artist portrait and Oriadé release cover.
    'davido': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/bb20fa59263d537ce7a27160b8471aed/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/c1eb4ca22f60cab34fec32e24d805b0f/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/125372'
    },
    // Use Drake's matching Deezer artist portrait and Take Care artwork.
    'drake': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/eb0ed5b21d1ea5af021fc074ded0e91f/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/6e7a6c8f36669dcd11abe7e7c3222e91/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/246791'
    },
    // Use Mavo's matching Deezer artist portrait and CALIENTE release cover.
    'mavo': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/9c9ba47564fc5bc4a8b428e2b65d925d/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/d774217c4413d1b7ad172d50f9b36e6a/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/5054583'
    },
    // Use Olamide's matching Deezer artist portrait and Time and Space cover.
    'olamide': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/6d7293331b766b60e024a2b6c12ec939/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/eb2f848858956a094d5ce6d4f7296970/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/3744641'
    },
    // Match the legacy Rihana account to Rihanna's own profile and ANTI artwork.
    'rihana': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/b78cdc205fae2641b89208e78b30e1b3/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/4fc5f387624c25de0ec96b4719e3a36d/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/564'
    },
    // Use Wizkid's matching Deezer artist portrait and Morayo release art.
    'wizkid': {
        profile: 'https://cdn-images.dzcdn.net/images/artist/171332ffcaa66c2b5583d7630297be88/1000x1000-000000-80-0-0.jpg',
        banner: 'https://cdn-images.dzcdn.net/images/cover/abc1e9a3c70d9ee2784cdefc48a3ae3b/1000x1000-000000-80-0-0.jpg',
        source: 'https://www.deezer.com/artist/3933641'
    }
};

// Normalize account names so capitalization differences do not block a match.
const normalize = (value) => value.toLocaleLowerCase().trim();
// Connect to the configured database before finding artist accounts.
await connectDB();
// Track which artist profiles were updated for a concise result summary.
const updated = [];
// Load only musician accounts so listener and admin profiles remain untouched.
const artists = await User.find({ role: 'musician' });
// Add images to matched artists while preserving any profile images they already chose.
for (const artist of artists) {
    // Look up the verified image pair using the normalized artist display name.
    const images = artistImages[normalize(artist.name)];
    // Leave accounts without a matching image source unchanged.
    if (!images) continue;
    // Fill only a missing artist portrait so later artist uploads are not overwritten.
    if (!artist.artistImageUrl) artist.artistImageUrl = images.profile;
    // Fill only a missing banner photo so existing artist banners are preserved.
    if (!artist.artistBannerUrl) artist.artistBannerUrl = images.banner;
    // Save this account only when a profile image or banner was added.
    if (artist.isModified('artistImageUrl') || artist.isModified('artistBannerUrl')) {
        // Persist both image links together for this artist account.
        await artist.save();
        // Keep only the account name and source link for the completion report.
        updated.push({ artist: artist.name, source: images.source });
    }
}
// Report updated artist names and count without exposing account credentials.
console.log(JSON.stringify({ updatedCount: updated.length, updated }));
// Close the database connection cleanly after the image backfill finishes.
await mongoose.disconnect();
