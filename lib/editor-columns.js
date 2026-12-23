import { Node } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { COLUMN_LAYOUTS, DEFAULT_COLUMN_LAYOUT, readColumnLayout } from "@/lib/columns";

// What a column holds: any of the issue's blocks but columns and sections (lib/columns.js).
export const COLUMN_CONTENT = "(paragraph | heading | blockquote | bulletList | orderedList | horizontalRule | image | callout | button | socials | htmlBlock)+";

// Blocks side by side, two or three columns (lib/columns.js), in its layout, null for two equal ones. Its toolbar is
// its node view's (components/BlockColumns.jsx).
export const Columns = Node.create({
	name: "columns",
	group: "block",
	content: "column{2,3}",
	defining: true,
	isolating: true,

	addAttributes() {
		return {
			layout: {
				default: null,
				parseHTML: (element) => {
					const layout = readColumnLayout(element.getAttribute("data-layout"));
					return layout === DEFAULT_COLUMN_LAYOUT ? null : layout;
				},
				renderHTML: ({ layout }) => {
					const name = readColumnLayout(layout);
					return name === DEFAULT_COLUMN_LAYOUT ? {} : { "data-layout": name };
				},
			},
		};
	},

	parseHTML() {
		return [{ tag: "div[data-columns]" }];
	},

	renderHTML({ HTMLAttributes }) {
		return ["div", { "data-columns": "", ...HTMLAttributes }, 0];
	},

	addCommands() {
		return {
			// Columns in place of the empty line the cursor is on, or after the block it's in, the cursor in the first.
			insertColumns:
				(layout = DEFAULT_COLUMN_LAYOUT) =>
				({ state, tr, dispatch }) => {
					const { $from } = state.selection;
					if ($from.depth < 1 || isInColumn(state)) return false;
					const node = createColumns(state.schema, layout);
					const parent = $from.node($from.depth - 1);
					const index = $from.index($from.depth - 1);
					const isEmptyLine = $from.parent.isTextblock && $from.parent.content.size === 0;
					if (isEmptyLine && !parent.canReplaceWith(index, index + 1, node.type)) return false;
					if (!isEmptyLine && !parent.canReplaceWith(index + 1, index + 1, node.type)) return false;
					if (dispatch) {
						const at = isEmptyLine ? $from.before() : $from.after();
						if (isEmptyLine) tr.replaceWith(at, $from.after(), node);
						else tr.insert(at, node);
						// Into the columns, the first column and its paragraph.
						tr.setSelection(TextSelection.create(tr.doc, at + 3)).scrollIntoView();
					}
					return true;
				},
		};
	},
});

// One column: it can't be joined to the next or lifted out of its columns by the keyboard.
export const Column = Node.create({
	name: "column",
	content: COLUMN_CONTENT,
	isolating: true,

	parseHTML() {
		return [{ tag: "div[data-column]" }];
	},

	renderHTML() {
		return ["div", { "data-column": "" }, 0];
	},
});

export function createColumns(schema, layout = DEFAULT_COLUMN_LAYOUT) {
	const count = COLUMN_LAYOUTS[readColumnLayout(layout)].length;
	const name = readColumnLayout(layout);
	return schema.nodes.columns.create({ layout: name === DEFAULT_COLUMN_LAYOUT ? null : name }, Array.from({ length: count }, () => createColumn(schema)));
}

function createColumn(schema, content = null) {
	return schema.nodes.column.create(null, content ?? schema.nodes.paragraph.create());
}

export function isInColumn(state) {
	const { $from } = state.selection;
	for (let depth = $from.depth; depth > 0; depth -= 1) if ($from.node(depth).type.name === "column") return true;
	return false;
}

// The columns at pos in another layout, in one step: a third column added empty, or a third one's blocks moved to the
// end of the second. Null for the layout they're in.
export function changeColumnsLayout(state, pos, layout) {
	const node = state.doc.nodeAt(pos);
	if (node?.type.name !== "columns") return null;
	const name = readColumnLayout(layout);
	const count = COLUMN_LAYOUTS[name].length;
	const attrs = { ...node.attrs, layout: name === DEFAULT_COLUMN_LAYOUT ? null : name };
	if (readColumnLayout(node.attrs.layout) === name && node.childCount === count) return null;
	const columns = [];
	node.forEach((column) => columns.push(column));
	while (columns.length < count) columns.push(createColumn(state.schema));
	while (columns.length > count) {
		const last = columns.pop();
		const previous = columns.pop();
		columns.push(previous.copy(previous.content.append(last.content)));
	}
	return state.tr.replaceWith(pos, pos + node.nodeSize, node.type.create(attrs, columns));
}

// The columns at pos gone, their blocks one after another in their place.
export function removeColumns(state, pos) {
	const node = state.doc.nodeAt(pos);
	if (node?.type.name !== "columns") return null;
	const blocks = [];
	node.forEach((column) => column.forEach((block) => blocks.push(block)));
	return state.tr.replaceWith(pos, pos + node.nodeSize, blocks);
}
