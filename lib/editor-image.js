import Image from "@tiptap/extension-image";
import { readButtonRadius } from "@/lib/buttons";
import { getDisplaySize } from "@/lib/upload-image";

// A picture placed left, center or right of the column (lib/clean-html.js IMAGE_ALIGNMENTS), square unless it has
// corners of its own, 0 to 40 pixels or "full" (lib/buttons.js readButtonRadius). Centered square ones carry no
// attribute, so issues written before alignment and corners keep their markup.
export const ImageAligned = Image.extend({
	addAttributes() {
		return {
			...this.parent?.(),
			align: {
				default: "center",
				parseHTML: (element) => readAlign(element.getAttribute("data-align")),
				renderHTML: ({ align }) => (align === "center" ? {} : { "data-align": align }),
			},
			// Fills the width it's in: in an email, the column from side to side.
			fullWidth: {
				default: false,
				parseHTML: (element) => element.getAttribute("data-width") === "full",
				renderHTML: ({ fullWidth }) => (fullWidth ? { "data-width": "full" } : {}),
			},
			radius: {
				default: null,
				parseHTML: (element) => readButtonRadius(element.getAttribute("data-radius")),
				renderHTML: ({ radius }) => {
					const value = readButtonRadius(radius);
					return value === null ? {} : { "data-radius": value };
				},
			},
		};
	},

	// The resizable picture's own view sets its width in its style, so the corners go in as a variable of their own, as
	// the website writes them (lib/safe-html.js).
	addNodeView() {
		const parent = this.parent?.();
		if (!parent) return null;
		return (props) => {
			const view = parent(props);
			const picture = view.dom instanceof HTMLImageElement ? view.dom : view.dom.querySelector("img");
			const round = (node) => picture?.style.setProperty("--image-radius", getRadiusValue(node.attrs.radius));
			round(props.node);
			const update = view.update?.bind(view);
			if (update) {
				view.update = (node, ...rest) => {
					const isUpdated = update(node, ...rest);
					if (isUpdated) round(node);
					return isUpdated;
				};
			}
			return view;
		};
	},
});

export function getRadiusValue(radius) {
	const value = readButtonRadius(radius);
	return value === null ? "0px" : `${value === "full" ? 999 : value}px`;
}

function readAlign(value) {
	return value === "left" || value === "right" ? value : "center";
}

// A picture replaced from its toolbar keeps the width it was given in the issue, so the layout around it stays as it
// was, and takes the new one's height at that width; one with no width yet takes the new one's size.
export function getReplacedSize(currentWidth, { width, height }) {
	const kept = Number(currentWidth) > 0 ? Number(currentWidth) : null;
	if (!(width > 0 && height > 0)) return kept ? { width: kept, height: null } : {};
	const display = getDisplaySize({ width, height });
	const next = kept ?? display.width;
	return { width: next, height: Math.round((height * next) / width) };
}
