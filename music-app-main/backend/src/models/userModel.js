// Import Mongoose for defining user documents.
import mongoose from 'mongoose';
// Import bcrypt to store passwords as secure hashes.
import bcrypt from 'bcrypt';

// Define the fields and validation rules for all account roles.
const userSchema = new mongoose.Schema({
    // Store the account holder's display name.
    name: { type: String, required: true, trim: true },
    // Store a unique, normalized email address for login.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Store a password hash and omit it from normal query results.
    password: { type: String, required: true, select: false },
    // Distinguish standard users, musicians, and administrators.
    role: { type: String, enum: ['user', 'musician', 'admin'], default: 'user' },
    // Prevent suspended accounts from accessing protected routes.
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    // Store songs this account has liked for its personal music library.
    likedSongs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Music' }],
    // Store musicians followed by this listener.
    followedArtists: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    // Store the musician's public biography.
    artistBio: { type: String, trim: true, default: '', maxlength: 1000 },
    // Store the musician's public profile image URL.
    artistImageUrl: { type: String, default: '' },
    // Store the Cloudinary public ID for profile image cleanup.
    artistImagePublicId: { type: String, default: '' },
    // Store the musician's public profile banner URL.
    artistBannerUrl: { type: String, default: '' },
    // Store the Cloudinary public ID for banner cleanup.
    artistBannerPublicId: { type: String, default: '' }
// Add automatic createdAt and updatedAt fields.
}, { timestamps: true });

// Hash a password whenever a new or changed password is saved.
userSchema.pre('save', async function hashPassword() {
    // Avoid hashing a password again when unrelated profile fields change.
    if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});

// Register and export the MongoDB account model.
const User = mongoose.model('User', userSchema);
// Make the account model available to controllers and middleware.
export default User;
