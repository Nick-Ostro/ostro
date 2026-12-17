import assert from "node:assert/strict";
import { test } from "node:test";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { renderIssueBody } from "../lib/archive-content.js";
import { getEmailButtonHtml } from "../lib/buttons.js";
import { cleanRichHtml } from "../lib/clean-html.js";
import { getEmailTextSize, inlineCustomStyles } from "../lib/custom-styles.js";
import { ButtonBlock } from "../lib/editor-button.js";
import { Callout, getBoxVariables } from "../lib/editor-callout.js";
import { TextAlign, TextColor, TextSize } from "../lib/editor-text-style.js";
import { renderEmailBody } from "../lib/render-email.js";
import { sanitizeIssueHtml } from "../lib/safe-html.js";
import { getEmailTheme, resolveTheme } from "../lib/themes.js";

const THEME = getEmailTheme(resolveTheme(null));

test("the cleaner keeps a text color, a size and a button's colors only when they're what the editor writes", () => {
	assert.equal(cleanRichHtml('<p>A <span data-text-color="#C4471F">red</span> word</p>'), '<p>A <span data-text-color="#c4471f">red</span> word</p>');
	assert.equal(cleanRichHtml('<p><span data-text-color="#abc">short</span></p>'), '<p><span data-text-color="#aabbcc">short</span></p>');
	for (const value of ["red", "javascript:alert(1)", "url(x)", ""]) {
		assert.equal(cleanRichHtml(`<p><span data-text-color="${value}">x</span></p>`), "<p><span>x</span></p>", value);
	}
	assert.equal(cleanRichHtml('<p><span style="color:red">x</span></p>'), "<p><span>x</span></p>", "a pasted style stays out");
	assert.equal(cleanRichHtml('<p><span data-text-color="#000" onclick="x">x</span></p>'), '<p><span data-text-color="#000000">x</span></p>');
	assert.equal(cleanRichHtml('<h1 data-size="xlarge">Big</h1><p data-size="small">Small</p>'), '<h1 data-size="xlarge">Big</h1><p data-size="small">Small</p>');
	assert.equal(cleanRichHtml('<h2 data-size="huge" id="x">H</h2>'), '<h2 id="x">H</h2>');
	assert.equal(
		cleanRichHtml('<div data-button="" data-align="left" data-bg="#123456" data-fg="#FFF"><a href="https://example.com">Go</a></div>'),
		'<div data-button="" data-align="left" data-bg="#123456" data-fg="#ffffff"><a href="https://example.com">Go</a></div>'
	);
	assert.equal(
		cleanRichHtml('<div data-button="" data-bg="blue" data-fg="#000000"><a href="https://example.com">Go</a></div>'),
		'<div data-button="" data-fg="#000000"><a href="https://example.com">Go</a></div>'
	);
});

test("emails write the colors and sizes inline, and a button with its own colors keeps them in dark mode", () => {
	assert.equal(getEmailTextSize("h1", "large"), 38);
	assert.equal(getEmailTextSize("p", "small"), 14);
	assert.equal(
		inlineCustomStyles('<h2 id="a" data-size="xlarge">Hi <span data-text-color="#c4471f">there</span></h2>'),
		'<h2 id="a" style="font-size:36px;">Hi <span style="color:#c4471f;">there</span></h2>'
	);

	const body = renderEmailBody({
		format: "rich",
		html: '<h1 data-size="large">Big</h1><p>A <span data-text-color="#c4471f">red</span> word</p><div data-button="" data-bg="#123456" data-fg="#fafafa"><a href="https://example.com">Book</a></div><div data-button=""><a href="https://example.com">Plain</a></div>',
		theme: THEME,
	});
	assert.match(body, /<h1 style="font-size:38px;">Big<\/h1>/);
	assert.match(body, /<span style="color:#c4471f;">red<\/span>/);
	assert.match(body, /<td align="center" bgcolor="#123456" style="[^"]*background:#123456;[^"]*"><a href="https:\/\/example.com" style="[^"]*background:#123456;color:#fafafa;[^"]*">Book<\/a>/);
	assert.match(body, /<td class="email-button" align="center" bgcolor="[^"]+"[^>]*><a[^>]*>Plain<\/a>/, "a button in the theme's colors follows dark mode");
	assert.doesNotMatch(body, /data-text-color|data-size|data-bg/);

	const textOnly = getEmailButtonHtml({ href: "https://example.com", label: "Go", align: "center", text: "#000000" }, THEME);
	assert.match(textOnly, new RegExp(`bgcolor="${THEME.button}"`), "the theme's background with its own text color");
	assert.match(textOnly, /color:#000000;/);
	assert.doesNotMatch(textOnly, /email-button/);
});

test("the website shows the colors as checked inline styles and the sizes by attribute", () => {
	const html = sanitizeIssueHtml(
		'<p data-size="large">A <span data-text-color="#c4471f" style="position:fixed">red</span></p><div data-button="" data-bg="#123456" style="color:red"><a href="https://example.com">Go</a></div><div data-callout="" style="color:red">x</div>'
	);
	assert.equal(
		html,
		'<p data-size="large">A <span style="color:#c4471f">red</span></p><div data-button="" data-bg="#123456" style="--button-bg:#123456"><a href="https://example.com">Go</a></div><div data-callout="">x</div>'
	);
	assert.equal(sanitizeIssueHtml('<span data-text-color="red">x</span><span style="color:red">y</span>'), "<span>x</span><span>y</span>");

	const page = renderIssueBody({ format: "rich", html: '<h1 data-size="small">Hi <span data-text-color="#2563eb">blue</span></h1>' });
	assert.match(page.html ?? page, /<h1 data-size="small">Hi <span style="color:#2563eb">blue<\/span><\/h1>/);
});

test("the editor reads and writes them as the issue keeps them", () => {
	const schema = getSchema([StarterKit, ButtonBlock, TextColor, TextSize]);
	const element = (attributes) => ({ getAttribute: (name) => attributes[name] ?? null, querySelector: () => null });

	const red = schema.marks.textColor.create({ color: "#c4471f" });
	assert.deepEqual(schema.marks.textColor.spec.toDOM(red, true), ["span", { "data-text-color": "#c4471f", style: "color:#c4471f" }, 0]);
	const [rule] = schema.marks.textColor.spec.parseDOM;
	assert.equal(rule.tag, "span[data-text-color]");
	assert.equal(rule.getAttrs(element({ "data-text-color": "red" })), false, "a color that isn't hex isn't one");
	assert.deepEqual(schema.marks.textColor.spec.attrs.color.default, null);

	const heading = schema.node("heading", { level: 2, size: "large" }, [schema.text("Hi")]);
	assert.deepEqual(schema.nodes.heading.spec.toDOM(heading), ["h2", { "data-size": "large" }, 0]);
	const plain = schema.node("paragraph", null, [schema.text("Hi")]);
	assert.deepEqual(schema.nodes.paragraph.spec.toDOM(plain), ["p", {}, 0]);

	const button = schema.node("button", { href: "https://example.com", background: "#123456", text: "#ffffff" }, [schema.text("Go")]);
	assert.deepEqual(schema.nodes.button.spec.toDOM(button), [
		"div",
		{ "data-button": "", "data-bg": "#123456", "data-fg": "#ffffff" },
		["a", { href: "https://example.com" }, 0],
	]);
	const [buttonRule] = schema.nodes.button.spec.parseDOM;
	const read = buttonRule.getAttrs(element({ "data-bg": "#ABCDEF", "data-fg": "white" }));
	assert.deepEqual([read.background, read.text ?? null], ["#abcdef", null], "a color that isn't hex keeps the theme's");
});

test("a button keeps its size, its corners and a second line, in the issue, the email and on the website", async () => {
	const { readButtonRadius } = await import("../lib/buttons.js");
	assert.equal(readButtonRadius("full"), "full");
	assert.equal(readButtonRadius("12"), "12");
	assert.equal(readButtonRadius("07"), "7");
	for (const value of ["41", "999", "-1", "1.5", "12px", "", null]) assert.equal(readButtonRadius(value), null, String(value));

	const stored = '<div data-button="" data-size="large" data-radius="full"><a href="https://example.com">Book<br>a table</a></div>';
	assert.equal(cleanRichHtml(stored), stored);
	assert.equal(
		cleanRichHtml('<div data-button="" data-radius="99" data-size="huge"><a href="https://example.com">Go</a></div>'),
		'<div data-button=""><a href="https://example.com">Go</a></div>'
	);

	const body = renderEmailBody({ format: "rich", html: stored, theme: THEME });
	assert.match(body, /border-radius:999px;/);
	assert.match(body, /padding:14px 30px;[^"]*font-size:19px;[^"]*line-height:24px;/);
	assert.match(body, />Book<br>a table<\/a>/);
	const square = renderEmailBody({ format: "rich", html: '<div data-button="" data-radius="0"><a href="https://example.com">Go</a></div>', theme: THEME });
	assert.match(square, /border-radius:0px;/);
	const themed = renderEmailBody({ format: "rich", html: '<div data-button=""><a href="https://example.com">Go</a></div>', theme: THEME });
	assert.match(themed, new RegExp(`border-radius:${THEME.radius.button}px;`), "without its own, the theme's corners");
	assert.match(themed, /padding:12px 24px;/);

	assert.equal(
		sanitizeIssueHtml('<div data-button="" data-size="small" data-radius="8"><a href="https://example.com">Go</a></div>'),
		'<div data-button="" data-size="small" data-radius="8" style="--button-radius:8px"><a href="https://example.com">Go</a></div>'
	);
	assert.equal(
		sanitizeIssueHtml('<div data-button="" data-size="big" data-radius="full;color:red"><a href="https://example.com">Go</a></div>'),
		'<div data-button=""><a href="https://example.com">Go</a></div>'
	);
});

test("in the editor, a button keeps its size and corners, and its text takes a line break", () => {
	const schema = getSchema([StarterKit, ButtonBlock]);
	const button = schema.node("button", { href: "https://example.com", size: "xlarge", radius: "full" }, [
		schema.text("Book"),
		schema.nodes.hardBreak.create(),
		schema.text("a table"),
	]);
	button.check();
	assert.deepEqual(schema.nodes.button.spec.toDOM(button)[1], { "data-button": "", "data-size": "xlarge", "data-radius": "full" });
	assert.equal(schema.nodes.button.allowsMarkType(schema.marks.bold), false, "still no formatting");
});

test("in the editor, a box keeps its own styles, and draws them as the website does", () => {
	const schema = getSchema([StarterKit, Callout]);
	const attrs = { color: "blue", background: "#112233", text: null, padding: 8, radius: 0, border: "#ff0000", borderWidth: 3 };
	const box = schema.node("callout", attrs, [schema.node("paragraph", null, [schema.text("Hi")])]);
	assert.deepEqual(schema.nodes.callout.spec.toDOM(box)[1], {
		"data-callout": "",
		"data-color": "blue",
		"data-bg": "#112233",
		"data-padding": "8",
		"data-radius": "0",
		"data-border": "#ff0000",
		"data-border-width": "3",
	});
	assert.deepEqual(getBoxVariables(attrs), {
		"--box-own-background": "#112233",
		"--box-padding": "8px",
		"--box-radius": "0px",
		"--box-border": "3px solid #ff0000",
	});
	assert.deepEqual(getBoxVariables({ padding: 999, border: null, borderWidth: 2 }), {});
});

test("a paragraph or a heading keeps its alignment, with its size, in the issue, the email and on the website", () => {
	const stored = '<h2 id="menu" data-size="large" data-text-align="center">Menu</h2><p data-text-align="right">Right</p>';
	assert.equal(cleanRichHtml(stored), stored);
	assert.equal(cleanRichHtml('<p data-text-align="justify" style="text-align:center">Odd</p>'), "<p>Odd</p>");

	const body = renderEmailBody({ format: "rich", html: stored });
	assert.ok(body.includes('<h2 id="menu" style="font-size:30px;text-align:center;">Menu</h2>'));
	assert.ok(body.includes('<p style="text-align:right;">Right</p>'));

	assert.equal(sanitizeIssueHtml(stored), stored);
	assert.doesNotMatch(sanitizeIssueHtml('<p data-text-align="left;color:red">x</p>'), /left|color/);

	const schema = getSchema([StarterKit, TextAlign, TextSize]);
	const paragraph = schema.node("paragraph", { textAlign: "center", size: "small" }, [schema.text("Hi")]);
	assert.deepEqual(schema.nodes.paragraph.spec.toDOM(paragraph)[1], { "data-text-align": "center", "data-size": "small" });
});

test("a divider keeps a color and a thickness of its own, checked, in the issue, the email and on the website", async () => {
	const { DividerStyled } = await import("../lib/editor-divider.js");
	const stored = '<hr data-color="#ff0000" data-thickness="3">';
	assert.equal(cleanRichHtml(stored), stored);
	assert.equal(cleanRichHtml('<hr data-color="red" data-thickness="1" style="border:9px solid">'), "<hr>", "one pixel is the theme's");
	assert.equal(cleanRichHtml('<hr data-thickness="40">'), "<hr>");

	const body = renderEmailBody({ format: "rich", html: `${stored}<hr data-thickness="2"><hr>` });
	assert.ok(body.includes('<hr style="border-top-width:3px;border-top-color:#ff0000;"><hr style="border-top-width:2px;"><hr>'));

	assert.equal(sanitizeIssueHtml(stored), '<hr data-color="#ff0000" data-thickness="3" style="--hr-color:#ff0000;--hr-size:3px" />');
	assert.equal(sanitizeIssueHtml('<hr data-color="#ff0000;x" data-thickness="2;y" style="display:none">'), "<hr />");

	const schema = getSchema([StarterKit.configure({ horizontalRule: false }), DividerStyled]);
	const divider = schema.node("horizontalRule", { color: "#00ff00", thickness: 4 });
	assert.deepEqual(schema.nodes.horizontalRule.spec.toDOM(divider), [
		"hr",
		{ "data-color": "#00ff00", "data-thickness": "4", style: "--hr-color:#00ff00;--hr-size:4px" },
	]);
	assert.deepEqual(schema.nodes.horizontalRule.spec.toDOM(schema.node("horizontalRule")), ["hr", {}]);
});
