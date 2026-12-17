import assert from "node:assert/strict";
import { test } from "node:test";
import { getReplacedSize } from "../lib/editor-image.js";

test("a replaced picture keeps the width it had in the issue, at the new one's shape", () => {
	assert.deepEqual(getReplacedSize(300, { width: 1600, height: 900 }), { width: 300, height: 169 });
	assert.deepEqual(getReplacedSize("288", { width: 800, height: 800 }), { width: 288, height: 288 });
	assert.deepEqual(getReplacedSize(null, { width: 1600, height: 800 }), { width: 600, height: 300 }, "no width yet: the new one's, up to the email's");
	assert.deepEqual(getReplacedSize(400, {}), { width: 400, height: null }, "a picture of unknown size keeps the width alone");
	assert.deepEqual(getReplacedSize(0, {}), {});
});

test("pictures are square unless they have corners of their own, in the issue, the email and on the website", async () => {
	const { getSchema } = await import("@tiptap/core");
	const { default: StarterKit } = await import("@tiptap/starter-kit");
	const { ImageAligned, getRadiusValue } = await import("../lib/editor-image.js");
	const { cleanRichHtml } = await import("../lib/clean-html.js");
	const { renderEmailBody } = await import("../lib/render-email.js");
	const { sanitizeIssueHtml } = await import("../lib/safe-html.js");
	const { resolveTheme, getEmailTheme } = await import("../lib/themes.js");

	const rounded = '<img src="https://example.com/a.png" alt="" data-radius="12">';
	assert.equal(cleanRichHtml(rounded), rounded);
	assert.equal(cleanRichHtml('<img src="https://example.com/a.png" data-radius="99">'), '<img src="https://example.com/a.png">');

	const theme = getEmailTheme(resolveTheme({ preset: "sunset", radius: "large" }));
	assert.match(renderEmailBody({ format: "rich", html: '<img src="https://example.com/a.png">', theme }), /border-radius:0px;/, "whatever the theme's corners");
	assert.match(renderEmailBody({ format: "rich", html: rounded, theme }), /border-radius:12px;"/);
	assert.match(renderEmailBody({ format: "rich", html: '<img src="https://example.com/a.png" data-radius="full">', theme }), /border-radius:999px;/);
	assert.doesNotMatch(renderEmailBody({ format: "rich", html: rounded, theme }), /data-radius/);

	assert.equal(sanitizeIssueHtml(rounded), '<img src="https://example.com/a.png" alt="" data-radius="12" style="--image-radius:12px" />');
	assert.equal(sanitizeIssueHtml('<img src="https://example.com/a.png" style="border-radius:50%">'), '<img src="https://example.com/a.png" />');

	const schema = getSchema([StarterKit, ImageAligned]);
	const node = schema.node("image", { src: "https://example.com/a.png", radius: "full" });
	assert.equal(schema.nodes.image.spec.toDOM(node)[1]["data-radius"], "full");
	assert.equal(schema.nodes.image.spec.toDOM(schema.node("image", { src: "https://example.com/a.png" }))[1]["data-radius"], undefined);
	assert.equal(getRadiusValue(null), "0px");
	assert.equal(getRadiusValue("full"), "999px");
	assert.equal(getRadiusValue("8"), "8px");
});
