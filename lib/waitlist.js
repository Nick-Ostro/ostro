import "server-only";
import { connectDb } from "@/lib/db";
import WaitlistEntry from "@/models/WaitlistEntry";

const ADMIN_LIST_LIMIT = 1000;

// True when it's new, false when the address was already on it.
export async function addToWaitlist(email) {
	await connectDb();
	const result = await WaitlistEntry.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
	return result.upsertedCount > 0;
}

// Newest first, for the admin page.
export async function listWaitlist() {
	await connectDb();
	const [entries, total] = await Promise.all([
		WaitlistEntry.find().sort({ createdAt: -1 }).limit(ADMIN_LIST_LIMIT).select({ email: 1, createdAt: 1 }).lean(),
		WaitlistEntry.countDocuments(),
	]);
	return { entries, total };
}
