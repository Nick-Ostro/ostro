import { Node } from "@tiptap/core";
import { BOX_STYLE_ATTRIBUTES, readBoxColor, readBoxStyles } from "@/lib/callouts";

// A box around any blocks, in one of its colors (lib/callouts.js), null for gray, and any styles of its own, each null
// for the theme's. It renders the archive's markup, so the editor shows it exactly as readers will.
export const Callout = Node.create({
	name: "callout",
	group: "block",
	content: "block+",
	defining: true,

	addAttributes() {
		const own = Object.fromEntries(
			Object.entries(BOX_STYLE_ATTRIBUTES).map(([key, attribute]) => [
				key,
				{
					default: null,
					parseHTML: (element) => readBoxStyles(readAttributes(element))[key],
					renderHTML: () => ({}),
				},
			])
		);
		return {
			color: {
				default: null,
				parseHTML: (element) => {
					const color = readBoxColor(element.getAttribute("data-color"));
					return color === "gray" ? null : color;
				},
				renderHTML: ({ color }) => (readBoxColor(color) === "gray" ? {} : { "data-color": readBoxColor(color) }),
			},
			...own,
		};
	},

	parseHTML() {
		return [{ tag: "div[data-callout]" }];
	},

	renderHTML({ node, HTMLAttributes }) {
		return ["div", { "data-callout": "", ...HTMLAttributes, ...getBoxAttributes(node.attrs) }, 0];
	},
});

function readAttributes(element) {
	return Object.fromEntries(Object.entries(BOX_STYLE_ATTRIBUTES).map(([key, attribute]) => [key, element.getAttribute(attribute)]));
}

// A box's own styles as it's kept, checked together: a border's width only with its color.
export function getBoxAttributes(attrs) {
	const styles = readBoxStyles(attrs);
	return Object.fromEntries(
		Object.entries(BOX_STYLE_ATTRIBUTES)
			.filter(([key]) => styles[key] !== null)
			.map(([key, attribute]) => [attribute, String(styles[key])])
	);
}

// The same styles as the variables the stylesheet draws a box with (app/globals.css), as the website writes them.
export function getBoxVariables(attrs) {
	const styles = readBoxStyles(attrs);
	return {
		...(styles.background && { "--box-own-background": styles.background }),
		...(styles.text && { "--box-own-text": styles.text }),
		...(styles.padding !== null && { "--box-padding": `${styles.padding}px` }),
		...(styles.radius !== null && { "--box-radius": `${styles.radius}px` }),
		...(styles.border && { "--box-border": `${styles.borderWidth}px solid ${styles.border}` }),
	};
}
