import sanitizeHtml from "sanitize-html";
import { BOX_COLORS } from "./callouts.js";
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
import { TEXT_SIZES, readHexColor } from "./custom-styles.js";

// The cleaners match tags with patterns; this parses the HTML, so whatever they miss can't run on the
// archive page. Client components import clean-html.js and render-email.js, so the package stays here.
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const SIZE_ATTRIBUTE = { name: "data-size", values: TEXT_SIZES };
const OPTIONS = {
	allowedTags: CONTENT_TAGS,
	allowedAttributes: {
		...KEPT_ATTRIBUTES,
		// A color and a size set in the editor (lib/custom-styles.js): a text color shows as its inline style, which
		// transformTags writes from the checked color, and a size as the page's stylesheet draws it.
		span: ["style"],
		p: [SIZE_ATTRIBUTE],
		h1: [SIZE_ATTRIBUTE],
		h2: ["id", SIZE_ATTRIBUTE],
		h3: ["id", SIZE_ATTRIBUTE],
		img: [
			...KEPT_ATTRIBUTES.img,
			{ name: "loading", values: ["lazy"] },
			{ name: "fetchpriority", values: ["high"] },
			{ name: "decoding", values: ["async"] },
		],
		div: [
			{ name: "data-callout", values: [""] },
			{ name: "data-color", values: BOX_COLORS },
			{ name: "data-html-block", values: [""] },
			{ name: "data-button", values: [""] },
			{ name: "data-video", values: [""] },
			{ name: "data-align", values: ["left", "right"] },
			"data-bg",
			"data-fg",
			"style",
		],
	},
	// Only the styles transformTags writes, from colors it checked.
	allowedStyles: {
		span: { color: [HEX_COLOR] },
		div: { "--button-bg": [HEX_COLOR], "--button-fg": [HEX_COLOR] },
	},
	transformTags: { span: colorSpan, div: buttonColors },
	allowedEmptyAttributes: ["alt", "data-callout", "data-html-block", "data-button", "data-video"],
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

// A button's own colors (lib/buttons.js) as the variables its link is drawn with (app/globals.css), and only when they
// are colors. Any other <div> keeps no style.
function buttonColors(tagName, attribs) {
	const { style: _style, "data-bg": bg, "data-fg": fg, ...rest } = attribs;
	if (!("data-button" in attribs)) return { tagName, attribs: rest };
	const background = readHexColor(bg);
	const text = readHexColor(fg);
	const styles = [background && `--button-bg:${background}`, text && `--button-fg:${text}`].filter(Boolean);
	return {
		tagName,
		attribs: {
			...rest,
			...(background && { "data-bg": background }),
			...(text && { "data-fg": text }),
			...(styles.length > 0 && { style: styles.join(";") }),
		},
	};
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
