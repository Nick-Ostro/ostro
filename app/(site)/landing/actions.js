"use server";

import { headers } from "next/headers";
import { notifyActivity } from "@/lib/alerts";
import { isBotRequest } from "@/lib/bot-check";
import { isCloud } from "@/lib/config";
import { getEmailSuggestion } from "@/lib/email-typos";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";
import { siteExtensions } from "@/lib/site-extensions";
import { normalizeEmail } from "@/lib/validation";
import { addToWaitlist } from "@/lib/waitlist";

const JOINS_PER_IP = { name: "waitlist-ip", limit: 5, window: "1 h" };
const FAILED_MESSAGE = "Couldn't add you just now. Try again in a minute.";

// The landing page's waitlist. Joining twice says the same as joining once, so the form tells nobody who's on it.
export async function joinWaitlist(_state, formData) {
	if (!isCloud() || !siteExtensions.landingPath) return { error: FAILED_MESSAGE };
	const email = normalizeEmail(formData.get("email"));
	if (!email) return { error: "Enter a valid email" };
	if (await isBotRequest("waitlist")) return { error: FAILED_MESSAGE };
	if (await isRateLimited({ ...JOINS_PER_IP, key: getClientIp(await headers()) })) return { error: "Too many tries. Try again in an hour." };
	const suggestion = getEmailSuggestion(email);
	if (suggestion) return { error: `Did you mean ${suggestion}?`, value: suggestion };
	try {
		if (await addToWaitlist(email)) await notifyActivity(["Joined the waitlist", email]);
	} catch (error) {
		console.error("[waitlist] Could not add:", error.message);
		return { error: FAILED_MESSAGE };
	}
	return { joined: email };
}
