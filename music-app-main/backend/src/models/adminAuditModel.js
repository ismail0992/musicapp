// Import Mongoose to define administrator audit events.
import mongoose from 'mongoose';

// Preserve who changed a role or content/account status and what changed.
const adminAuditSchema = new mongoose.Schema({
    // Link the event to the administrator who made the change.
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Describe the type of administrative action.
    action: { type: String, required: true, maxlength: 80 },
    // Identify the affected record type.
    targetType: { type: String, required: true, maxlength: 30 },
    // Store the target ID as text to support multiple model types.
    targetId: { type: String, required: true },
    // Preserve a readable target label if that record is later deleted.
    targetLabel: { type: String, default: '', maxlength: 180 },
    // Store the old and new values for the change.
    fromValue: { type: String, default: '' },
    toValue: { type: String, default: '' }
}, { timestamps: true });

// Index the log by newest event for the admin activity page.
adminAuditSchema.index({ createdAt: -1 });

// Register the administrator audit model.
const AdminAudit = mongoose.model('AdminAudit', adminAuditSchema);
// Export the audit model to admin handlers.
export default AdminAudit;
