import mongoose from "mongoose";

// Someone who joined the landing page's waitlist while Ostro takes one (lib/waitlist.js). Joining twice keeps the first
// date.
const waitlistEntrySchema = new mongoose.Schema(
	{
		email: { type: String, required: true, lowercase: true, trim: true },
	},
	{ timestamps: true }
);

waitlistEntrySchema.index({ email: 1 }, { unique: true });
waitlistEntrySchema.index({ createdAt: -1 });

export default mongoose.models.WaitlistEntry || mongoose.model("WaitlistEntry", waitlistEntrySchema);
