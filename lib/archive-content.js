import { getAppUrl } from "./config.js";
import { toIssueBody } from "./issue-body.js";
import { sanitizeHtmlBlock, sanitizeIssueHtml } from "./safe-html.js";
import { getSocialsWebHtml, replaceSocials } from "./socials.js";
import { getFixedMode, resolveTheme } from "./themes.js";

// The first picture is the hero, so it loads right away; the rest wait until they scroll into view.
function prioritizeImages(html) {
	let index = 0;
	return html.replace(/<img\b([^>]*?)\/?>/gi, (_, attributes) => {
		index += 1;
		const loading = index === 1 ? ' fetchpriority="high"' : ' loading="lazy"';
		return `<img${attributes}${loading} decoding="async">`;
	});
}

// An issue's content on its archive page (lib/issue-body.js). Inline HTML becomes part of the page, so it goes through
// the sanitizer last, however it was stored, and the editor's HTML blocks through it on their own terms, with their
// inline styles. HTML issues keep their own design in a sandboxed frame, which measures its height once pictures load,
// so nothing in it loads lazily.
// theme: the newsletter's, whose colors its social icons are in, as in its emails.
export function renderIssueBody(campaign, theme = null) {
	const clean = (html) => sanitizeIssueHtml(drawSocials(prioritizeImages(html), theme));
	return toIssueBody(campaign, { clean, cleanBlock: sanitizeHtmlBlock });
}

// Social icons as pictures of the colors the emails have, the theme's light ones unless it has one mode.
function drawSocials(html, theme) {
	if (!html.includes("data-socials")) return html;
	const resolved = resolveTheme(theme);
	const { colors } = resolved.modes[getFixedMode(resolved) ?? "light"];
	const colorsOf = { text: colors.text, background: colors.background, baseUrl: getAppUrl() };
	return replaceSocials(html, (settings, icons) => getSocialsWebHtml(settings, icons, colorsOf));
}
