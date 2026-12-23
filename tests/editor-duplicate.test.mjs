import assert from "node:assert/strict";
import { test } from "node:test";
import { Node, getSchema } from "@tiptap/core";
import { EditorState, NodeSelection, TextSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { Callout } from "../lib/editor-callout.js";
import { Column, Columns } from "../lib/editor-columns.js";
import { duplicateBlockAt, findDuplicateTarget } from "../lib/editor-duplicate.js";

const others = ["image", "button", "socials", "htmlBlock"].map((name) => Node.create({ name, group: "block", atom: true, addAttributes: () => ({ src: { default: null } }) }));
const schema = getSchema([StarterKit, Callout, Columns, Column, ...others]);
const p = (text) => schema.node("paragraph", null, [schema.text(text)]);

function texts(node) {
	const found = [];
	node.forEach((child) => found.push(child.type.name === "image" ? `image:${child.attrs.src}` : child.textContent));
	return found;
}

test("the block the cursor is in is copied right after it, the cursor in the copy at the same place", () => {
	const doc = schema.node("doc", null, [p("One"), p("Two")]);
	const state = EditorState.create({ doc, selection: TextSelection.create(doc, 3) });
	const target = findDuplicateTarget(state);
	assert.equal(target, 0);
	const next = state.apply(duplicateBlockAt(state, target));
	assert.deepEqual(texts(next.doc), ["One", "One", "Two"]);
	assert.equal(next.selection.from, 3 + 5, "in the copy, after its first two letters");
});

test("a picture in a column is copied in its column, selected, and a line of a list copies the list", () => {
	const columns = schema.node("columns", null, [
		schema.node("column", null, [schema.node("image", { src: "https://example.com/a.png" }), p("Caption")]),
		schema.node("column", null, [p("Right")]),
	]);
	const list = schema.node("bulletList", null, [schema.node("listItem", null, [p("Item")])]);
	const doc = schema.node("doc", null, [columns, list]);
	const imagePos = 2;
	const state = EditorState.create({ doc, selection: NodeSelection.create(doc, imagePos) });
	assert.equal(findDuplicateTarget(state), imagePos);
	const next = state.apply(duplicateBlockAt(state, imagePos));
	assert.deepEqual(texts(next.doc.child(0).child(0)), ["image:https://example.com/a.png", "image:https://example.com/a.png", "Caption"]);
	assert.ok(next.selection instanceof NodeSelection);
	assert.equal(next.selection.node.type.name, "image");

	const inList = EditorState.create({ doc, selection: TextSelection.create(doc, columns.nodeSize + 4) });
	const target = findDuplicateTarget(inList);
	assert.equal(inList.doc.nodeAt(target).type.name, "bulletList");
});

test("a box copies whole, and nothing that isn't a block does", () => {
	const doc = schema.node("doc", null, [schema.node("callout", { color: "yellow" }, [p("Tip")])]);
	const state = EditorState.create({ doc, selection: NodeSelection.create(doc, 0) });
	const next = state.apply(duplicateBlockAt(state, findDuplicateTarget(state)));
	assert.equal(next.doc.childCount, 2);
	assert.equal(next.doc.child(1).attrs.color, "yellow");
	assert.equal(duplicateBlockAt(state, null), null);
	assert.equal(duplicateBlockAt(state, 2), null, "inside the paragraph's text");
});
