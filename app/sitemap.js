import { isCloud } from "@/lib/config";
import { DOC_PAGES } from "@/lib/docs/llms";
import { HELP_PATH, getHelpArticles, getHelpHref } from "@/lib/help";
import { siteExtensions } from "@/lib/site-extensions";
import { getSiteUrl } from "@/lib/site-url";

// The public pages, on the marketing site's host where there is one: the docs, the help center, and on Ostro its
// marketing site's. Archive hosts get
// their own sitemap.xml (proxy.js).
export default function sitemap() {
	const appUrl = getSiteUrl();
	return [
		...(isCloud() && siteExtensions.landingPath ? ["/"] : []),
		...(isCloud() ? siteExtensions.publicPages : []),
		...DOC_PAGES.map(({ href }) => href),
		HELP_PATH,
		...getHelpArticles().map(({ slug }) => getHelpHref(slug)),
	].map((path) => ({
		url: path === "/" ? appUrl : `${appUrl}${path}`,
	}));
}
