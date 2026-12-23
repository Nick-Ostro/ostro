import { NodeSelection, TextSelection } from "@tiptap/pm/state";

// The top-level block holding the selection swaps with the one above (-1) or below (1), and the selection moves with it.
// Nothing happens at either end of the document, or for a selection that spans several blocks.
export function moveBlock(state, direction) {
	const { doc, selection } = state;
	const index = selection.$from.index(0);
	const target = index + direction;
	if (target < 0 || target >= doc.childCount) return null;
	const start = getBlockStart(doc, index);
	const block = doc.child(index);
	const end = start + block.nodeSize;
	if (selection.to > end) return null;

	const neighbor = doc.child(target);
	const insertAt = direction < 0 ? start - neighbor.nodeSize : start + neighbor.nodeSize;
	const tr = state.tr.delete(start, end).insert(insertAt, block);
	const shift = insertAt - start;
	const moved =
		selection instanceof NodeSelection
			? NodeSelection.create(tr.doc, selection.from + shift)
			: TextSelection.create(tr.doc, selection.anchor + shift, selection.head + shift);
	return tr.setSelection(moved).scrollIntoView();
}

// Where a block dragged by its grip lands (lib/editor-block-handle.js): before the first other top-level block whose
// middle is below the pointer, else at the end. middles: each top-level block's middle on screen, in order, as they're
// laid out with the gap the dragged one leaves; index: the dragged one's, which doesn't count.
export function findDropIndex(middles, index, y) {
	const found = middles.findIndex((middle, at) => at !== index && y < middle);
	return found === -1 ? middles.length : found;
}

// The top-level block at index moves before the one at target, or to the end for the document's child count, in one
// step, and stays selected. Null where it already is.
export function moveBlockTo(state, index, target) {
	const { doc } = state;
	if (index < 0 || index >= doc.childCount || target < 0 || target > doc.childCount || target === index || target === index + 1) return null;
	const block = doc.child(index);
	const from = getBlockStart(doc, index);
	const insertAt = getBlockStart(doc, target) - (target > index ? block.nodeSize : 0);
	const tr = state.tr.delete(from, from + block.nodeSize).insert(insertAt, block);
	return tr.setSelection(NodeSelection.create(tr.doc, insertAt));
}

// The position before the document's child at index, or its end past the last one.
export function getBlockStart(doc, index) {
	let pos = 0;
	for (let child = 0; child < index; child += 1) pos += doc.child(child).nodeSize;
	return pos;
}

// What holds blocks one under another, besides the issue itself, which a grip's block can be dragged into and out of.
export const BLOCK_CONTAINERS = new Set(["callout", "column", "section"]);
// Blocks that only go in the issue itself: a box or a section in another of them would be lost on the reader.
const TOP_LEVEL_ONLY = new Set(["callout", "section"]);

// The block a grip moves at a position (posAtCoords' { pos, inside }): the innermost whose parent is the issue, a box, a
// column or a section. A line of a list moves its list, and columns move whole from their own space. Null outside any.
export function findMovablePos(doc, { pos, inside = -1 }) {
	if (inside >= 0) {
		const node = doc.nodeAt(inside);
		const $inside = doc.resolve(inside);
		if (node?.isBlock && ($inside.depth === 0 || BLOCK_CONTAINERS.has($inside.parent.type.name))) return inside;
	}
	const $pos = doc.resolve(inside >= 0 ? inside : pos);
	for (let depth = $pos.depth; depth >= 1; depth -= 1) {
		const parent = $pos.node(depth - 1);
		if (depth === 1 || BLOCK_CONTAINERS.has(parent.type.name)) return $pos.before(depth);
	}
	return null;
}

// Where a block lands in parent (-1 for the issue itself, else its position): before its child at index, or past its
// last one.
export function getChildStart(doc, parentPos, index) {
	if (parentPos < 0) return getBlockStart(doc, index);
	const parent = doc.nodeAt(parentPos);
	let pos = parentPos + 1;
	for (let child = 0; child < Math.min(index, parent.childCount); child += 1) pos += parent.child(child).nodeSize;
	return pos;
}

// Whether the block can go in parent (-1 for the issue) at index: the parent's own rules, never inside the block itself,
// and a box or a section only in the issue.
export function canMoveInto(doc, from, parentPos, index) {
	const node = doc.nodeAt(from);
	const parent = parentPos < 0 ? doc : doc.nodeAt(parentPos);
	if (!node || !parent || index < 0 || index > parent.childCount) return false;
	if (parentPos >= from && parentPos < from + node.nodeSize) return false;
	if (parentPos >= 0 && TOP_LEVEL_ONLY.has(node.type.name)) return false;
	return parent.canReplaceWith(index, index, node.type);
}

// The block at from moves into parent (-1 for the issue) before its child at index, in one step, and stays selected. A
// box, a column or a section it leaves empty keeps an empty line, as they can't be empty. Null where it can't go, or
// where it already is.
export function moveNodeTo(state, from, parentPos, index) {
	const { doc } = state;
	if (!canMoveInto(doc, from, parentPos, index)) return null;
	const node = doc.nodeAt(from);
	const insertAt = getChildStart(doc, parentPos, index);
	if (insertAt === from || insertAt === from + node.nodeSize) return null;
	const source = doc.resolve(from).parent;
	const tr = state.tr.insert(insertAt, node);
	const afterInsert = tr.steps.length;
	const start = tr.mapping.map(from, 1);
	const end = tr.mapping.map(from + node.nodeSize, -1);
	if (source !== doc && source.childCount === 1) tr.replaceWith(start, end, state.schema.nodes.paragraph.create());
	else tr.delete(start, end);
	const landed = tr.mapping.slice(afterInsert).map(insertAt, 1);
	return tr.setSelection(NodeSelection.create(tr.doc, landed));
}
