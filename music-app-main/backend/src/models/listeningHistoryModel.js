// Import Mongoose to define personal listening events.
import mongoose from 'mongoose';

// Store each authenticated listener's recent song plays separately from global stream totals.
const listeningHistorySchema = new mongoose.Schema({
    // Link the event to the listener who played the track.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Link the event to the song that was played.
    song: { type: mongoose.Schema.Types.ObjectId, ref: 'Music', required: true },
    // Record when playback was started.
    playedAt: { type: Date, default: Date.now, index: true }
}, { timestamps: true });

// Keep each user's newest events quick to retrieve.
listeningHistorySchema.index({ user: 1, playedAt: -1 });

// Register the personal listening history model.
const ListeningHistory = mongoose.model('ListeningHistory', listeningHistorySchema);
// Export the model for user and playback controllers.
export default ListeningHistory;
