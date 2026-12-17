import { isActionLink } from "./action-links.js";
import { readHexColor, readTextSize } from "./custom-styles.js";

// Buttons in issues: a link drawn as a button in the newsletter's button colors and corners (lib/themes.js), on the left,
// in the center or on the right of the column. An issue keeps each one as <div data-button=""><a href="…">Text</a></div>,
// with data-align="left" or "right" unless it's centered, so what only reads links, like click tracking, the click
// report and the plain-text email, gets a link. Emails (lib/render-email.js) and the website (app/globals.css) draw it,
// and what a button can be set to later goes on its <div> the same way.
export const BUTTON_ALIGNMENTS = ["left", "center", "right"];
export const BUTTON_MARKER = ' data-button=""';
export const BUTTON_PROBLEM = "Add text and a link to each button";
// A button's <div> as the issue's cleaner writes it (lib/clean-html.js): its tag name in group 1, its place in group 2,
// and what its writer set, if anything (lib/custom-styles.js): its background in group 3, its text color in group 4, its
// size in group 5 and its corners in group 6.
export const BUTTON_START_PATTERN =
	/<(div) data-button=""(?: data-align="(left|center|right)")?(?: data-bg="(#[0-9a-f]{6})")?(?: data-fg="(#[0-9a-f]{6})")?(?: data-size="(small|large|xlarge)")?(?: data-radius="(full|\d{1,2})")?>/gi;
// A button's own corners: a radius in pixels from square up to this, or "full", round ends whatever its height.
export const MAX_BUTTON_RADIUS = 40;
// The padding and text size of each size, normal's the email's usual one.
const BUTTON_SIZES = {
	small: { padding: "8px 16px", fontSize: 14, lineHeight: 18 },
	normal: { padding: "12px 24px", fontSize: 16, lineHeight: 20 },
	large: { padding: "14px 30px", fontSize: 19, lineHeight: 24 },
	xlarge: { padding: "16px 36px", fontSize: 22, lineHeight: 28 },
};

const BUTTON_LINK_PATTERN = /^\s*<a\b([^>]*)>([\s\S]*)<\/a>\s*$/i;
const BUTTON_HREF_PATTERN = /\shref="([^"]*)"/i;
const BUTTON_LINK_SCHEME = /^(?:https?:|mailto:)/i;
// Outlook on Windows leaves a link's padding out: it pads the cell under the link instead, in the button's color.
// The cell an email's button is drawn in, which mail apps in dark mode repaint in the theme's dark colors.
export const EMAIL_BUTTON_CLASS = "email-button";

export function readButtonAlign(value) {
	return value === "left" || value === "right" ? value : "center";
}

// What a button can open: a web address, an email address as a mailto: link, or the link Ostro fills in for each
// reader of the confirmation and last-chance emails (lib/action-links.js).
export function isButtonLink(href) {
	return BUTTON_LINK_SCHEME.test(String(href ?? "")) || isActionLink(href);
}

// "full", or a whole number of pixels from 0 to MAX_BUTTON_RADIUS as a string; null for anything else.
export function readButtonRadius(value) {
	const text = String(value ?? "").trim();
	if (text === "full") return "full";
	return /^\d{1,2}$/.test(text) && Number(text) <= MAX_BUTTON_RADIUS ? String(Number(text)) : null;
}

// A button's <div> attributes as the cleaner keeps them: the marker, its place unless it's centered, and what its writer
// set, each only when it's what the editor writes: its colors, its size and its corners.
export function getButtonAttributes({ align, background, text, size, radius } = {}) {
	const place = readButtonAlign(align);
	const bg = readHexColor(background);
	const fg = readHexColor(text);
	const scale = readTextSize(size);
	const corners = readButtonRadius(radius);
	return [
		BUTTON_MARKER,
		place === "center" ? "" : ` data-align="${place}"`,
		bg ? ` data-bg="${bg}"` : "",
		fg ? ` data-fg="${fg}"` : "",
		scale ? ` data-size="${scale}"` : "",
		corners === null ? "" : ` data-radius="${corners}"`,
	].join("");
}

// What's in a button's <div>, when it's one link: its address, a web or email one or none, and its text as HTML. null
// for anything else.
export function readButton(content) {
	const match = BUTTON_LINK_PATTERN.exec(content);
	if (!match || /<\/?a\b/i.test(match[2])) return null;
	const href = BUTTON_HREF_PATTERN.exec(match[1])?.[1];
	return { href: isButtonLink(href) ? href : null, label: match[2] };
}

// A button in an email: tables, which every app lays out, the outer one placing it in the column. Its colors and corners
// are the email theme's (getEmailTheme), its letters the body's font. Colors its writer chose replace the theme's, and
// stay as they are in a reader's dark mode: without the class, the dark mode's styles leave the button alone.
// Its size sets its padding and its letters, and its corners, its own or the theme's, round to a pill at "full". A
// line break in its text is a <br>.
export function getEmailButtonHtml({ href, label, align, background = null, text = null, size = null, radius = null }, theme) {
	const corners = readButtonRadius(radius);
	const pixels = corners === "full" ? 999 : corners === null ? theme.radius.button : Number(corners);
	const rounding = `border-radius:${pixels}px;`;
	const { padding, fontSize, lineHeight } = BUTTON_SIZES[readTextSize(size) ?? "normal"];
	const link = href ? ` href="${href}"` : "";
	const bg = readHexColor(background) ?? theme.button;
	const fg = readHexColor(text) ?? theme.buttonText;
	const isThemed = !readHexColor(background) && !readHexColor(text);
	const className = isThemed ? ` class="${EMAIL_BUTTON_CLASS}"` : "";
	return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;"><tr><td align="${align}"><table role="presentation" align="${align}" cellpadding="0" cellspacing="0" border="0"><tr><td${className} align="center" bgcolor="${bg}" style="${rounding}background:${bg};mso-padding-alt:${padding};"><a${link} style="display:inline-block;padding:${padding};${rounding}background:${bg};color:${fg};font-family:${theme.fonts.body};font-size:${fontSize}px;font-weight:600;line-height:${lineHeight}px;text-decoration:none;">${label}</a></td></tr></table></td></tr></table>`;
}
