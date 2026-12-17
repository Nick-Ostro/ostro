import { Extension } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";

// What holds blocks one after another, where a copy lands next to the block it copies.
const CONTAINERS = new Set(["doc", "column", "callout", "section"]);

// The block a duplicate copies: the one selected, else the one the cursor is in, a whole list or quote rather than a
// line of it, inside the box, column or section around it. Its position, or null.
export function findDuplicateTarget(state) {
	const { selection } = state;
	if (selection instanceof NodeSelection && CONTAINERS.has(selection.$from.parent.type.name)) return selection.from;
	const { $from } = selection;
	for (let depth = $from.depth; depth > 0; depth -= 1) {
		if (CONTAINERS.has($from.node(depth - 1).type.name)) return $from.before(depth);
	}
	return null;
}

// The block at pos copied right after it, in one step, the copy selected: the cursor at the same place in its text,
// or the whole copy for a picture, a divider or a block of blocks. Null where it isn't a block.
export function duplicateBlockAt(state, pos) {
	const node = pos === null ? null : state.doc.nodeAt(pos);
	if (!node?.isBlock) return null;
	const after = pos + node.nodeSize;
	const tr = state.tr.insert(after, node.type.create(node.attrs, node.content, node.marks));
	const { selection } = state;
	const isInside = selection.from > pos && selection.to < after && !(selection instanceof NodeSelection);
	const moved = isInside
		? TextSelection.create(tr.doc, selection.anchor + node.nodeSize, selection.head + node.nodeSize)
		: NodeSelection.create(tr.doc, after);
	return tr.setSelection(moved).scrollIntoView();
}

// ⌘D (Ctrl+D) copies the block the cursor is in, or the one selected, right after it.
export const DuplicateBlock = Extension.create({
	name: "duplicateBlock",

	addCommands() {
		return {
			duplicateBlock:
				(pos = null) =>
				({ state, dispatch }) => {
					const target = pos ?? findDuplicateTarget(state);
					const tr = duplicateBlockAt(state, target);
					if (!tr) return false;
					if (dispatch) dispatch(tr);
					return true;
				},
		};
	},

	addKeyboardShortcuts() {
		return { "Mod-d": () => this.editor.commands.duplicateBlock() };
	},
});
