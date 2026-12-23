import sanitizeHtml from "sanitize-html";
import { BOX_COLORS, BOX_STYLE_ATTRIBUTES, readBoxStyles } from "./callouts.js";
import {
	CONTENT_TAGS,
	HTML_BLOCK_ATTRIBUTES,
	HTML_BLOCK_CSS_MARGIN,
	HTML_BLOCK_CSS_VALUE,
	HTML_BLOCK_STYLES,
	HTML_BLOCK_TAGS,
	KEPT_ATTRIBUTES,
	cleanBlockHtml,
} from "./clean-html.js";
import { readButtonRadius } from "./buttons.js";
import { COLUMN_LAYOUTS } from "./columns.js";
import { SOCIAL_NETWORK_IDS } from "./social-icons.js";
import { TEXT_ALIGNS, TEXT_SIZES, readDividerStyles, readHexColor, readTextSize } from "./custom-styles.js";

// The cleaners match tags with patterns; this parses the HTML, so whatever they miss can't run on the
// archive page. Client components import clean-html.js and render-email.js, so the package stays here.
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const SIZE_ATTRIBUTE = { name: "data-size", values: TEXT_SIZES };
const ALIGN_ATTRIBUTE = { name: "data-text-align", values: TEXT_ALIGNS };
const OPTIONS = {
	allowedTags: CONTENT_TAGS,
	allowedAttributes: {
		...KEPT_ATTRIBUTES,
		// A color and a size set in the editor (lib/custom-styles.js): a text color shows as its inline style, which
		// transformTags writes from the checked color, and a size and an alignment as the page's stylesheet draws them.
		span: ["style"],
		hr: ["data-color", "data-thickness", "style"],
		a: ["href", "target", "rel", { name: "data-network", values: SOCIAL_NETWORK_IDS }],
		p: [SIZE_ATTRIBUTE, ALIGN_ATTRIBUTE],
		h1: [SIZE_ATTRIBUTE, ALIGN_ATTRIBUTE],
		h2: ["id", SIZE_ATTRIBUTE, ALIGN_ATTRIBUTE],
		h3: ["id", SIZE_ATTRIBUTE, ALIGN_ATTRIBUTE],
		img: [
			...KEPT_ATTRIBUTES.img,
			{ name: "loading", values: ["lazy"] },
			{ name: "fetchpriority", values: ["high"] },
			{ name: "decoding", values: ["async"] },
			"style",
		],
		div: [
			{ name: "data-callout", values: [""] },
			{ name: "data-columns", values: [""] },
			{ name: "data-column", values: [""] },
			{ name: "data-socials", values: [""] },
			{ name: "data-layout", values: Object.keys(COLUMN_LAYOUTS) },
			{ name: "data-color", values: BOX_COLORS },
			{ name: "data-html-block", values: [""] },
			{ name: "data-button", values: [""] },
			{ name: "data-video", values: [""] },
			{ name: "data-align", values: ["left", "right"] },
			"data-bg",
			"data-fg",
			"data-size",
			"data-radius",
			"data-padding",
			"data-border",
			"data-border-width",
			"style",
		],
	},
	// Only the styles transformTags writes, from colors it checked.
	allowedStyles: {
		span: { color: [HEX_COLOR] },
		img: { "--image-radius": [/^\d{1,3}px$/] },
		hr: { "--hr-color": [HEX_COLOR], "--hr-size": [/^\dpx$/] },
		div: {
			"--button-bg": [HEX_COLOR],
			"--button-fg": [HEX_COLOR],
			"--button-radius": [/^\d{1,3}px$/],
			"--box-own-background": [HEX_COLOR],
			"--box-own-text": [HEX_COLOR],
			"--box-padding": [/^\d{1,2}px$/],
			"--box-radius": [/^\d{1,2}px$/],
			"--box-border": [/^\dpx solid #[0-9a-f]{6}$/],
		},
	},
	transformTags: { span: colorSpan, div: buttonColors, img: pictureCorners, hr: dividerStyles },
	allowedEmptyAttributes: ["alt", "data-callout", "data-columns", "data-column", "data-html-block", "data-button", "data-video"],
	allowedSchemes: ["http", "https", "mailto"],
	allowProtocolRelative: false,
	exclusiveFilter: isOffWebImage,
};

// An HTML block's markup (lib/clean-html.js), its inline styles read declaration by declaration. Its pictures load as
// they scroll into view.
const BLOCK_OPTIONS = {
	allowedTags: HTML_BLOCK_TAGS,
	allowedAttributes: {
		...HTML_BLOCK_ATTRIBUTES,
		img: [...HTML_BLOCK_ATTRIBUTES.img, { name: "loading", values: ["lazy"] }, { name: "decoding", values: ["async"] }],
	},
	allowedStyles: {
		"*": Object.fromEntries(HTML_BLOCK_STYLES.map((name) => [name, [name.startsWith("margin") ? HTML_BLOCK_CSS_MARGIN : HTML_BLOCK_CSS_VALUE]])),
	},
	allowedEmptyAttributes: ["alt"],
	allowedSchemes: ["http", "https", "mailto", "tel"],
	allowedSchemesByTag: { img: ["http", "https"] },
	allowProtocolRelative: false,
	exclusiveFilter: isOffWebImage,
	transformTags: { img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy", decoding: "async" } }) },
};

// A <span> keeps a color set in the editor, as an inline style, and nothing else.
function colorSpan(tagName, attribs) {
	const color = readHexColor(attribs["data-text-color"]);
	return { tagName, attribs: color ? { style: `color:${color}` } : {} };
}

// A button's own colors and corners (lib/buttons.js) as the variables its link is drawn with (app/globals.css), and its
// size as the stylesheet reads it, each only when it's what the editor writes. Any other <div> keeps none of them.
function buttonColors(tagName, attribs) {
	if ("data-layout" in attribs && !Object.hasOwn(COLUMN_LAYOUTS, attribs["data-layout"])) return buttonColors(tagName, withoutKey(attribs, "data-layout"));
	if ("data-callout" in attribs) return boxStyles(tagName, attribs);
	const { style: _style, "data-bg": bg, "data-fg": fg, "data-size": sized, "data-radius": rounded, ...rest } = attribs;
	for (const name of BOX_ONLY_ATTRIBUTES) delete rest[name];
	if (!("data-button" in attribs)) return { tagName, attribs: rest };
	const background = readHexColor(bg);
	const text = readHexColor(fg);
	const size = readTextSize(sized);
	const radius = readButtonRadius(rounded);
	const styles = [
		background && `--button-bg:${background}`,
		text && `--button-fg:${text}`,
		radius !== null && `--button-radius:${radius === "full" ? 999 : radius}px`,
	].filter(Boolean);
	return {
		tagName,
		attribs: {
			...rest,
			...(background && { "data-bg": background }),
			...(text && { "data-fg": text }),
			...(size && { "data-size": size }),
			...(radius !== null && { "data-radius": radius }),
			...(styles.length > 0 && { style: styles.join(";") }),
		},
	};
}

function withoutKey(object, key) {
	const { [key]: _removed, ...rest } = object;
	return rest;
}

const BOX_ONLY_ATTRIBUTES = ["data-padding", "data-border", "data-border-width"];

// A box's own styles (lib/callouts.js), checked, as the variables the stylesheet draws it with, and the attributes the
// stylesheet picks its rules by.
function boxStyles(tagName, attribs) {
	const { style: _style, ...rest } = attribs;
	for (const name of Object.values(BOX_STYLE_ATTRIBUTES)) delete rest[name];
	delete rest["data-size"];
	const own = readBoxStyles(Object.fromEntries(Object.entries(BOX_STYLE_ATTRIBUTES).map(([key, name]) => [key, attribs[name]])));
	const styles = [
		own.background && `--box-own-background:${own.background}`,
		own.text && `--box-own-text:${own.text}`,
		own.padding !== null && `--box-padding:${own.padding}px`,
		own.radius !== null && `--box-radius:${own.radius}px`,
		own.border && `--box-border:${own.borderWidth}px solid ${own.border}`,
	].filter(Boolean);
	const kept = Object.fromEntries(
		Object.entries(BOX_STYLE_ATTRIBUTES)
			.filter(([key]) => own[key] !== null)
			.map(([key, name]) => [name, String(own[key])])
	);
	return { tagName, attribs: { ...rest, ...kept, ...(styles.length > 0 && { style: styles.join(";") }) } };
}

// A divider's own color and thickness (lib/editor-divider.js) as the variables the stylesheet draws it with.
function dividerStyles(tagName, attribs) {
	const { color, thickness } = readDividerStyles({ color: attribs["data-color"], thickness: attribs["data-thickness"] });
	const styles = [color && `--hr-color:${color}`, thickness && `--hr-size:${thickness}px`].filter(Boolean);
	return {
		tagName,
		attribs: {
			...(color && { "data-color": color }),
			...(thickness && { "data-thickness": String(thickness) }),
			...(styles.length > 0 && { style: styles.join(";") }),
		},
	};
}

// A picture's own corners (lib/editor-image.js) as the variable the stylesheet rounds it with, square without them.
function pictureCorners(tagName, attribs) {
	const { style: _style, "data-radius": rounded, ...rest } = attribs;
	const radius = readButtonRadius(rounded);
	if (radius === null) return { tagName, attribs: rest };
	return { tagName, attribs: { ...rest, "data-radius": radius, style: `--image-radius:${radius === "full" ? 999 : radius}px` } };
}

function isOffWebImage(frame) {
	return frame.tag === "img" && !/^https?:\/\//i.test(frame.attribs.src ?? "");
}

export function sanitizeIssueHtml(html) {
	return sanitizeHtml(html, OPTIONS);
}

export function sanitizeHtmlBlock(html) {
	return sanitizeHtml(cleanBlockHtml(html), BLOCK_OPTIONS);
}
