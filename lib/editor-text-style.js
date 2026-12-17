import { Extension, Mark } from "@tiptap/core";
import { readHexColor, readTextAlign, readTextSize } from "@/lib/custom-styles";

// A color on any text, set from the format menu (components/MenuFormat.jsx). It's kept as <span data-text-color>
// (lib/custom-styles.js) and shown in the editor in its color.
export const TextColor = Mark.create({
	name: "textColor",
	// Next to a link or bold, the same span holds the color, whichever came first.
	spanning: true,

	addAttributes() {
		return { color: { default: null, parseHTML: (element) => readHexColor(element.getAttribute("data-text-color")), rendered: false } };
	},

	parseHTML() {
		return [{ tag: "span[data-text-color]", getAttrs: (element) => (readHexColor(element.getAttribute("data-text-color")) ? null : false) }];
	},

	renderHTML({ mark }) {
		return ["span", { "data-text-color": mark.attrs.color, style: `color:${mark.attrs.color}` }, 0];
	},

	addCommands() {
		return {
			setTextColor:
				(color) =>
				({ commands }) => {
					const value = readHexColor(color);
					return value ? commands.setMark(this.name, { color: value }) : commands.unsetMark(this.name, { extendEmptyMarkRange: true });
				},
			unsetTextColor:
				() =>
				({ commands }) =>
					commands.unsetMark(this.name, { extendEmptyMarkRange: true }),
		};
	},
});

// A paragraph's or a heading's size besides the normal one, set from the format menu: data-size on the block.
// Where a paragraph's or a heading's lines sit (lib/custom-styles.js), null for the left.
export const TextAlign = Extension.create({
	name: "textAlign",

	addGlobalAttributes() {
		return [
			{
				types: ["paragraph", "heading"],
				attributes: {
					textAlign: {
						default: null,
						parseHTML: (element) => readTextAlign(element.getAttribute("data-text-align")),
						renderHTML: (attributes) => (attributes.textAlign ? { "data-text-align": attributes.textAlign } : {}),
					},
				},
			},
		];
	},

	addCommands() {
		return {
			// Every paragraph and heading the selection touches; "left" or null puts them back on the left.
			setTextAlign:
				(align) =>
				({ tr, state, dispatch }) => {
					const value = readTextAlign(align);
					const { from, to } = state.selection;
					let isFound = false;
					state.doc.nodesBetween(from, to, (node, pos) => {
						if (node.type.name !== "paragraph" && node.type.name !== "heading") return true;
						isFound = true;
						if (dispatch && (node.attrs.textAlign ?? null) !== value) tr.setNodeAttribute(pos, "textAlign", value);
						return false;
					});
					return isFound;
				},
		};
	},
});

export const TextSize = Extension.create({
	name: "textSize",

	addGlobalAttributes() {
		return [
			{
				types: ["paragraph", "heading"],
				attributes: {
					size: {
						default: null,
						parseHTML: (element) => readTextSize(element.getAttribute("data-size")),
						renderHTML: (attributes) => (attributes.size ? { "data-size": attributes.size } : {}),
					},
				},
			},
		];
	},

	addCommands() {
		return {
			// Every paragraph and heading the selection touches; "normal" or null takes the size away.
			setTextSize:
				(size) =>
				({ tr, state, dispatch }) => {
					const value = readTextSize(size);
					const { from, to } = state.selection;
					let isFound = false;
					state.doc.nodesBetween(from, to, (node, pos) => {
						if (node.type.name !== "paragraph" && node.type.name !== "heading") return true;
						isFound = true;
						if (dispatch && (node.attrs.size ?? null) !== value) tr.setNodeAttribute(pos, "size", value);
						return false;
					});
					return isFound;
				},
		};
	},
});
