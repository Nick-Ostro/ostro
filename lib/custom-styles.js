import { normalizeHexColor } from "./colors.js";

// What the editor lets a writer set by hand, beyond the newsletter's theme: a color on any text, a size on a paragraph
// or a heading, and a button's own colors. An issue keeps each as a data attribute the cleaner checks (lib/clean-html.js):
// <span data-text-color="#c4471f">, <h1 data-size="large">, <div data-button="" data-bg="#…" data-fg="#…">. Emails
// write them as inline styles (lib/render-email.js), the website as inline styles too (lib/safe-html.js) and its
// stylesheet the sizes (app/globals.css). A color written by hand stays as it is in a reader's dark mode.

// The sizes besides the normal one, which carries no attribute, and how much each scales the block's usual size.
export const TEXT_SIZES = ["small", "large", "xlarge"];
export const TEXT_SIZE_SCALES = { small: 0.85, large: 1.25, xlarge: 1.5 };
export const TEXT_SIZE_LABELS = { small: "Small", normal: "Normal", large: "Large", xlarge: "Extra large" };
// The blocks a size goes on, and their usual size in an email, in pixels: the body's 16 and the website's heading
// sizes (app/globals.css) at that scale.
export const SIZED_TAGS = ["p", "h1", "h2", "h3"];
const EMAIL_SIZES = { p: 16, h1: 30, h2: 24, h3: 19 };

// "#c4471f" from a hex color in any case, with or without its #, or three digits; null for anything else.
export function readHexColor(value) {
	return normalizeHexColor(value);
}

// A divider's thicknesses, in pixels: 1 is the theme's.
export const DIVIDER_THICKNESSES = [1, 2, 3, 4, 6];

// A divider's own color and thickness, checked, or null where it has the theme's.
export function readDividerStyles({ color = null, thickness = null } = {}) {
	const size = Number(thickness);
	return {
		color: readHexColor(color),
		thickness: DIVIDER_THICKNESSES.includes(size) && size !== 1 ? size : null,
	};
}

const DIVIDER_PATTERN = /<hr\b([^>]*)>/gi;

// A divider's own color and thickness as the inline style every mail app reads, over the theme's in the stylesheet,
// whose dark mode color a color of its own keeps out.
function inlineDividers(html) {
	return html.replace(DIVIDER_PATTERN, (tag, attributes) => {
		const { color, thickness } = readDividerStyles({
			color: /\sdata-color="([^"]*)"/i.exec(attributes)?.[1],
			thickness: /\sdata-thickness="([^"]*)"/i.exec(attributes)?.[1],
		});
		if (!color && !thickness) return "<hr>";
		return `<hr style="${thickness ? `border-top-width:${thickness}px;` : ""}${color ? `border-top-color:${color};` : ""}">`;
	});
}

// Where a paragraph's or a heading's lines sit, besides on the left, which carries no attribute.
export const TEXT_ALIGNS = ["center", "right"];

export function readTextAlign(value) {
	return TEXT_ALIGNS.includes(value) ? value : null;
}

export function readTextSize(value) {
	return TEXT_SIZES.includes(value) ? value : null;
}

// A block's size in an email, in whole pixels.
export function getEmailTextSize(tag, size) {
	return Math.round(EMAIL_SIZES[tag] * TEXT_SIZE_SCALES[size]);
}

const COLOR_SPAN_PATTERN = /<span data-text-color="(#[0-9a-f]{6})">/gi;
const STYLED_BLOCK_PATTERN = /<(p|h1|h2|h3)\b([^>]*\sdata-(?:size|text-align)="[^"]*"[^>]*)>/gi;
const SIZE_PATTERN = /\sdata-size="([^"]*)"/i;
const ALIGN_PATTERN = /\sdata-text-align="([^"]*)"/i;

// The cleaned issue's colors, sizes and alignments as the inline styles every mail app reads. A heading's or
// paragraph's other attributes, like a heading's id, stay.
export function inlineCustomStyles(html) {
	return inlineDividers(html)
		.replace(COLOR_SPAN_PATTERN, (_, color) => `<span style="color:${color.toLowerCase()};">`)
		.replace(STYLED_BLOCK_PATTERN, (_, tag, attributes) => {
			const name = tag.toLowerCase();
			const size = readTextSize(SIZE_PATTERN.exec(attributes)?.[1]);
			const align = readTextAlign(ALIGN_PATTERN.exec(attributes)?.[1]);
			const rest = attributes.replace(SIZE_PATTERN, "").replace(ALIGN_PATTERN, "");
			const style = `${size ? `font-size:${getEmailTextSize(name, size)}px;` : ""}${align ? `text-align:${align};` : ""}`;
			return `<${name}${rest}${style ? ` style="${style}"` : ""}>`;
		});
}
