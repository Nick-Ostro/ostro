import assert from "node:assert/strict";
import { test } from "node:test";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { renderIssueBody } from "../lib/archive-content.js";
import { getEmailButtonHtml } from "../lib/buttons.js";
import { cleanRichHtml } from "../lib/clean-html.js";
import { getEmailTextSize, inlineCustomStyles } from "../lib/custom-styles.js";
import { ButtonBlock } from "../lib/editor-button.js";
import { TextColor, TextSize } from "../lib/editor-text-style.js";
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
