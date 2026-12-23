import assert from "node:assert/strict";
import { test } from "node:test";
import { Node, getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { cleanRichHtml } from "../lib/clean-html.js";
import { Callout } from "../lib/editor-callout.js";
import { getColumnShares, getColumnsAttributes, replaceColumns } from "../lib/columns.js";
import { Column, Columns, changeColumnsLayout, createColumns, isInColumn, removeColumns } from "../lib/editor-columns.js";
import { renderEmail, renderEmailBody } from "../lib/render-email.js";
import { sanitizeIssueHtml } from "../lib/safe-html.js";

const TWO = '<div data-columns=""><div data-column=""><p>Left</p></div><div data-column=""><p>Right</p></div></div>';

test("columns keep their layout, only one of the layouts, and nothing else", () => {
	assert.equal(cleanRichHtml(TWO), TWO);
	const wide = '<div data-columns="" data-layout="2-1"><div data-column=""><p>A</p></div><div data-column=""><p>B</p></div></div>';
	assert.equal(cleanRichHtml(wide), wide);
	assert.equal(
		cleanRichHtml('<div data-columns="x" data-layout="9-1" style="display:flex"><div data-column="1" class="c"><p>A</p></div></div>'),
		'<div data-columns=""><div data-column=""><p>A</p></div></div>'
	);
	assert.equal(getColumnsAttributes("1-1"), ' data-columns=""');
	assert.equal(getColumnsAttributes("1-1-1"), ' data-columns="" data-layout="1-1-1"');
	assert.deepEqual(getColumnShares("1-2", 2), [1 / 3, 2 / 3]);
	assert.deepEqual(getColumnShares("1-2", 3), [1 / 3, 1 / 3, 1 / 3], "a layout for another count of columns is ignored");
});

test("columns are read with what's in them, boxes and buttons included, and one left open runs to the end", () => {
	const html = `<p>Before</p><div data-columns="" data-layout="1-2"><div data-column=""><div data-callout=""><p>In a box</p></div></div><div data-column=""><div data-button=""><a href="https://example.com">Go</a></div></div></div><p>After</p>`;
	const seen = [];
	const result = replaceColumns(html, (layout, columns) => {
		seen.push({ layout, columns });
		return "[columns]";
	});
	assert.equal(result, "<p>Before</p>[columns]<p>After</p>");
	assert.deepEqual(seen, [
		{
			layout: "1-2",
			columns: ['<div data-callout=""><p>In a box</p></div>', '<div data-button=""><a href="https://example.com">Go</a></div>'],
		},
	]);
	assert.equal(
		replaceColumns('<div data-columns=""><div data-column=""><p>Open', (_layout, columns) => columns.join("|")),
		"<p>Open"
	);
	assert.equal(replaceColumns('<div data-columns=""></div><p>x</p>', () => "never"), "<p>x</p>");
	assert.equal(replaceColumns("<p>None</p>", () => "never"), "<p>None</p>");
});

test("emails draw columns as table cells that stack on a phone, with pictures no wider than their column", () => {
	const html =
		'<div data-columns="" data-layout="2-1"><div data-column=""><img src="https://example.com/a.png" width="1200" height="600" alt=""></div><div data-column=""><p>Text</p></div></div>';
	const body = renderEmailBody({ format: "rich", html });
	assert.match(body, /<table role="presentation" class="email-columns" width="100%"/);
	assert.match(body, /<td class="email-column" width="66.7%" valign="top" style="width:66.7%;vertical-align:top;padding:0 12px 0 0px;">/);
	assert.match(body, /<td class="email-column email-column-next" width="33.3%" valign="top" style="[^"]*padding:0 0px 0 12px;"><p>Text<\/p><\/td>/);
	assert.match(body, /<img style="display:block;width:100%;max-width:100%;[^"]*" src="https:\/\/example.com\/a.png" width="388" height="194"/, "it fills its two thirds, less half the gap");

	const { html: email } = renderEmail({ format: "rich", html, newsletter: { name: "Field notes" } });
	assert.match(email, /@media screen and \(max-width: 640px\) \{\n\.body \.email-column \{ display: block !important; width: 100% !important; padding: 0 !important; \}/);
});

test("the website draws columns from their attributes alone", () => {
	assert.equal(sanitizeIssueHtml(TWO), TWO);
	assert.equal(
		sanitizeIssueHtml('<div data-columns="" data-layout="1-2" style="color:red"><div data-column="">A</div></div>'),
		'<div data-columns="" data-layout="1-2"><div data-column="">A</div></div>'
	);
	assert.equal(
		sanitizeIssueHtml('<div data-columns="" data-layout="wide"><div data-column="">A</div></div>'),
		'<div data-columns=""><div data-column="">A</div></div>'
	);
});

// The other blocks a column takes, as stand-ins.
const others = ["image", "button", "socials", "htmlBlock"].map((name) => Node.create({ name, group: "block", atom: true }));
const schema = getSchema([StarterKit, Callout, Columns, Column, ...others]);
const paragraph = (text) => schema.node("paragraph", null, text ? [schema.text(text)] : []);
const column = (...texts) => schema.node("column", null, texts.map(paragraph));

test("columns go in place of an empty line, with the cursor in the first, but never in a column", () => {
	const doc = schema.node("doc", null, [paragraph("Intro"), paragraph()]);
	const state = EditorState.create({ doc, selection: TextSelection.create(doc, doc.child(0).nodeSize + 1) });
	const insertColumns = (layout) => Columns.config.addCommands.call({ name: "columns" }).insertColumns(layout);
	const tr = state.tr;
	assert.equal(insertColumns("1-1-1")({ state, tr, dispatch: true }), true);
	const next = state.apply(tr);
	const columns = next.doc.child(1);
	assert.equal(columns.type.name, "columns");
	assert.equal(columns.childCount, 3);
	assert.equal(columns.attrs.layout, "1-1-1");
	assert.equal(next.doc.childCount, 2, "the empty line became the columns");
	assert.ok(isInColumn(next));
	assert.equal(next.selection.$from.parent.type.name, "paragraph");
	assert.equal(next.selection.$from.index(1), 0, "in the first column");

	assert.equal(insertColumns()({ state: next, tr: next.tr, dispatch: true }), false);
});

test("columns change layout, keeping every block, and go back to blocks one after another", () => {
	const doc = schema.node("doc", null, [schema.node("columns", { layout: "1-1-1" }, [column("A"), column("B"), column("C", "D")])]);
	const state = EditorState.create({ doc });

	const two = state.apply(changeColumnsLayout(state, 0, "1-2"));
	const columns = two.doc.child(0);
	assert.equal(columns.attrs.layout, "1-2");
	assert.equal(columns.childCount, 2);
	assert.equal(columns.child(1).textContent, "BCD", "the third column's blocks end the second");

	const three = two.apply(changeColumnsLayout(two, 0, "1-1-1"));
	assert.equal(three.doc.child(0).childCount, 3);
	assert.equal(three.doc.child(0).child(2).textContent, "", "a new column starts empty");
	assert.equal(changeColumnsLayout(three, 0, "1-1-1"), null);

	const back = state.apply(removeColumns(state, 0));
	const texts = [];
	back.doc.forEach((node) => texts.push(node.textContent));
	assert.deepEqual(texts, ["A", "B", "C", "D"]);

	assert.equal(createColumns(schema, "2-1").toJSON().attrs.layout, "2-1");
	assert.equal(createColumns(schema).attrs.layout, null);
	assert.deepEqual(schema.nodes.columns.spec.toDOM(createColumns(schema, "1-2"))[1], { "data-columns": "", "data-layout": "1-2" });
});

test("columns nested deeper than a few levels are left as plain blocks", () => {
	const nested = Array.from({ length: 6 }).reduce((inner) => `<div data-columns=""><div data-column="">${inner}</div><div data-column=""><p>x</p></div></div>`, "<p>Deep</p>");
	const body = renderEmailBody({ format: "rich", html: nested });
	assert.equal(body.split('class="email-columns"').length - 1, 3);
	assert.ok(body.includes("<p>Deep</p>"));
});
