import { normalizeHexColor } from "./colors.js";
import { SOCIAL_NETWORK_IDS, getSocialNetwork } from "./social-icons.js";

// A row of social icons, each linking to a profile (components/BlockSocials.jsx). An issue keeps it as
// <div data-socials=""> with its settings as attributes, around an <a data-network="…" href="…"> for each icon, in
// order. Emails and the website draw each icon as a picture Ostro makes (app/api/social/[network]/route.js), as
// mail apps don't show drawings (SVG).
export const SOCIAL_SHAPES = ["circle", "rounded", "square", "none"];
export const SOCIAL_SHAPE_LABELS = { circle: "Circle", rounded: "Rounded", square: "Square", none: "Icon only" };
export const SOCIAL_SIZES = { small: 24, medium: 32, large: 40 };
export const SOCIAL_SIZE_LABELS = { small: "Small", medium: "Medium", large: "Large" };
export const SOCIAL_ALIGNMENTS = ["left", "center", "right"];
export const MAX_SOCIAL_ICONS = 12;
// The space between icons, in pixels.
export const SOCIAL_GAP = 12;
export const SOCIAL_DEFAULTS = { align: "center", shape: "circle", size: "medium" };
// The icon pictures, drawn this many times their size on the page for sharp screens.
const PICTURE_SCALE = 3;

// The block's settings from its attributes' values, each checked: an alignment, a shape and a size, and its colors,
// each null for the theme's: the shape's (bg), or "brand" for each network's own, and the icon's (fg).
export function readSocialsSettings({ align, shape, size, bg, fg } = {}) {
	return {
		align: SOCIAL_ALIGNMENTS.includes(align) ? align : SOCIAL_DEFAULTS.align,
		shape: SOCIAL_SHAPES.includes(shape) ? shape : SOCIAL_DEFAULTS.shape,
		size: Object.hasOwn(SOCIAL_SIZES, size) ? size : SOCIAL_DEFAULTS.size,
		bg: bg === "brand" ? "brand" : normalizeHexColor(bg),
		fg: normalizeHexColor(fg),
	};
}

// The block's <div> attributes as the cleaner keeps them, defaults left out.
export function getSocialsAttributes(values) {
	const settings = readSocialsSettings(values);
	let attributes = ' data-socials=""';
	for (const key of ["align", "shape", "size"]) {
		if (settings[key] !== SOCIAL_DEFAULTS[key]) attributes += ` data-${key}="${settings[key]}"`;
	}
	if (settings.bg) attributes += ` data-bg="${settings.bg}"`;
	if (settings.fg) attributes += ` data-fg="${settings.fg}"`;
	return attributes;
}

// An icon's link: an email address as a mailto: link for the email icon, any other as an https:// one, its scheme
// added when it's left out. Null for one that's neither.
export function readSocialUrl(network, value) {
	const text = String(value ?? "").trim();
	if (!text || text.length > 300 || /[\s"<>]/.test(text)) return null;
	if (network === "email") {
		const address = text.replace(/^mailto:/i, "");
		return /^[^@/?#]+@[^@/?#]+\.[^@/?#]+$/.test(address) ? `mailto:${address}` : null;
	}
	const url = /^https?:\/\//i.test(text) ? text : `https://${text.replace(/^\/+/, "")}`;
	try {
		const parsed = new URL(url);
		return /^https?:$/.test(parsed.protocol) && parsed.hostname.includes(".") ? parsed.href : null;
	} catch {
		return null;
	}
}

export function isSocialNetwork(value) {
	return SOCIAL_NETWORK_IDS.includes(value);
}

const SOCIALS_PATTERN = /<div data-socials=""([^>]*)>([\s\S]*?)<\/div>/gi;
const ICON_PATTERN = /<a\b([^>]*)>/gi;

function readAttribute(attributes, name) {
	return new RegExp(`\\s${name}="([^"]*)"`, "i").exec(attributes)?.[1] ?? null;
}

// Each socials block of cleaned issue HTML, as render(settings, icons) draws it: icons, { network, url } for each one
// with a link, in order. One with none goes.
export function replaceSocials(html, render) {
	return String(html ?? "").replace(SOCIALS_PATTERN, (_, attributes, inner) => {
		const settings = readSocialsSettings({
			align: readAttribute(attributes, "data-align"),
			shape: readAttribute(attributes, "data-shape"),
			size: readAttribute(attributes, "data-size"),
			bg: readAttribute(attributes, "data-bg"),
			fg: readAttribute(attributes, "data-fg"),
		});
		const icons = [...inner.matchAll(ICON_PATTERN)]
			.map(([, iconAttributes]) => {
				const network = readAttribute(iconAttributes, "data-network");
				const url = isSocialNetwork(network) ? readSocialUrl(network, decodeHref(readAttribute(iconAttributes, "href"))) : null;
				return url ? { network, url } : null;
			})
			.filter(Boolean)
			.slice(0, MAX_SOCIAL_ICONS);
		return icons.length > 0 ? render(settings, icons) : "";
	});
}

function decodeHref(value) {
	return value?.replaceAll("&amp;", "&") ?? null;
}

function escapeAttribute(value) {
	return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// An icon's colors: the shape's and the icon's, from the block's, the network's own for the brand style, or the
// theme's: its text color for the shape, its background for the icon, so the icons stand out from what's around them.
// Icon only has no shape, and the icon takes the shape's color.
// theme: { text, background }, the theme's own text color, as headings have it, not body text's softer one.
export function getSocialColors(settings, network, theme) {
	const brand = getSocialNetwork(network)?.brand ?? theme.text;
	if (settings.shape === "none") {
		const icon = settings.bg === "brand" ? brand : (settings.fg ?? settings.bg ?? theme.text);
		return { bg: null, fg: icon };
	}
	if (settings.bg === "brand") return { bg: brand, fg: settings.fg ?? (network === "snapchat" ? "#000000" : "#ffffff") };
	return { bg: settings.bg ?? theme.text, fg: settings.fg ?? theme.background };
}

// An email theme's (lib/themes.js getEmailTheme) colors as getSocialColors takes them.
function getEmailColors(theme) {
	return { text: theme.heading ?? theme.text, background: theme.background };
}

// Where an icon's picture is served, its colors without their #. baseUrl: the app's, for emails read anywhere.
export function getSocialIconUrl({ network, shape, bg, fg }, baseUrl = "") {
	const query = new URLSearchParams({ shape, fg: fg.slice(1), ...(bg && { bg: bg.slice(1) }) });
	return `${baseUrl}/api/social/${network}.png?${query}`;
}

// The icon's picture as SVG for the server to turn into a PNG, size pixels square: the shape, and the icon on it.
export function getSocialIconSvg({ network, shape, bg, fg }, size = 32 * PICTURE_SCALE) {
	const icon = getSocialNetwork(network);
	if (!icon) return null;
	const isBare = shape === "none" || !bg;
	const share = isBare ? 1 : 0.5;
	const offset = (size * (1 - share)) / 2;
	const scale = (size * share) / 24;
	const radius = { circle: size / 2, rounded: size * 0.22, square: 0 }[shape] ?? 0;
	const backdrop = isBare ? "" : `<rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>`;
	const mark = icon.fill
		? `<path d="${icon.fill}" fill="${fg}"/>`
		: `<g fill="none" stroke="${fg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon.stroke}</g>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${backdrop}<g transform="translate(${offset} ${offset}) scale(${scale})">${mark}</g></svg>`;
}

// The icons as an email draws them: a table of linked pictures, in a row where the block is aligned. theme: the
// email's colors, its gap and the app's URL for the pictures.
export function getSocialsEmailHtml(settings, icons, theme) {
	const size = SOCIAL_SIZES[settings.size];
	const colors = getEmailColors(theme);
	const cells = icons
		.map(({ network, url }, index) => {
			const picture = getSocialIconUrl({ network, shape: settings.shape, ...getSocialColors(settings, network, colors) }, theme.baseUrl);
			const label = getSocialNetwork(network).label;
			const padding = index === 0 ? 0 : SOCIAL_GAP;
			return `<td style="padding:0 0 0 ${padding}px;"><a href="${escapeAttribute(url)}" target="_blank" style="text-decoration:none;"><img src="${escapeAttribute(picture)}" width="${size}" height="${size}" alt="${label}" style="display:block;border:0;width:${size}px;height:${size}px;"></a></td>`;
		})
		.join("");
	return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:${theme.gap * 1.5}px 0;"><tr><td align="${settings.align}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${settings.align}" style="margin:${settings.align === "center" ? "0 auto" : "0"};"><tr>${cells}</tr></table></td></tr></table>`;
}

// The icons as the website draws them: the same pictures, linked, in a row the stylesheet aligns (app/globals.css).
// theme: { text, background, baseUrl }.
export function getSocialsWebHtml(settings, icons, theme) {
	const size = SOCIAL_SIZES[settings.size];
	const links = icons
		.map(({ network, url }) => {
			const picture = getSocialIconUrl({ network, shape: settings.shape, ...getSocialColors(settings, network, theme) }, theme.baseUrl);
			const label = getSocialNetwork(network).label;
			return `<a href="${escapeAttribute(url)}" data-network="${network}"><img src="${escapeAttribute(picture)}" width="${size}" height="${size}" alt="${label}" loading="lazy" decoding="async" /></a>`;
		})
		.join("");
	const align = settings.align === "center" ? "" : ` data-align="${settings.align}"`;
	return `<div data-socials=""${align}>${links}</div>`;
}
