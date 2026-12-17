import HorizontalRule from "@tiptap/extension-horizontal-rule";
import { readDividerStyles } from "@/lib/custom-styles";

// A divider in the theme's border color and one pixel, or in a color and a thickness of its own (lib/custom-styles.js
// readDividerStyles), each null for the theme's.
export const DividerStyled = HorizontalRule.extend({
	addAttributes() {
		return {
			...this.parent?.(),
			color: {
				default: null,
				parseHTML: (element) => readDividerStyles({ color: element.getAttribute("data-color") }).color,
				renderHTML: () => ({}),
			},
			thickness: {
				default: null,
				parseHTML: (element) => readDividerStyles({ thickness: element.getAttribute("data-thickness") }).thickness,
				renderHTML: () => ({}),
			},
		};
	},

	renderHTML({ node, HTMLAttributes }) {
		const { color, thickness } = readDividerStyles(node.attrs);
		const variables = [color && `--hr-color:${color}`, thickness && `--hr-size:${thickness}px`].filter(Boolean).join(";");
		return [
			"hr",
			{
				...HTMLAttributes,
				...(color && { "data-color": color }),
				...(thickness && { "data-thickness": String(thickness) }),
				...(variables && { style: variables }),
			},
		];
	},
});
