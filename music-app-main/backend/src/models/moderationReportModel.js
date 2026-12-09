// Import Mongoose to define user-submitted moderation reports.
import mongoose from 'mongoose';

// Define reports for tracks, albums, artists, or user accounts.
const moderationReportSchema = new mongoose.Schema({
    // Store the kind of content that was reported.
    targetType: { type: String, enum: ['song', 'album', 'artist', 'account'], required: true },
    // Store the target identifier as text so different content models can be referenced.
    targetId: { type: String, required: true, index: true },
    // Preserve the target's title at the time of reporting for deleted items.
    targetLabel: { type: String, required: true, trim: true, maxlength: 180 },
    // Link the report to the listener or musician who submitted it.
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Store the selected reason for review.
    reason: { type: String, required: true, trim: true, maxlength: 100 },
    // Store optional context supplied by the reporter.
    details: { type: String, default: '', trim: true, maxlength: 1000 },
    // Track the moderation workflow state.
    status: { type: String, enum: ['open', 'reviewed', 'resolved', 'dismissed'], default: 'open', index: true }
}, { timestamps: true });

// Return newest open reports first when admins load the moderation queue.
moderationReportSchema.index({ status: 1, createdAt: -1 });

// Register the report model.
const ModerationReport = mongoose.model('ModerationReport', moderationReportSchema);
// Export the report model for user and admin routes.
export default ModerationReport;
