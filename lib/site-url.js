import { getAppUrl, isCloud } from "@/lib/config";
import { siteExtensions } from "@/lib/site-extensions";

// Where the public pages are indexed: the marketing site's own host when it has one (siteExtensions.siteHost), else
// the app's.
export function getSiteUrl() {
	return isCloud() && siteExtensions.siteHost ? `https://${siteExtensions.siteHost}` : getAppUrl();
}
