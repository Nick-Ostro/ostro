import assert from "node:assert/strict";
import { test } from "node:test";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { cleanRichHtml } from "../lib/clean-html.js";
import { Socials, getStarterIcons } from "../lib/editor-socials.js";
import { renderEmail } from "../lib/render-email.js";
import { renderIssueBody } from "../lib/archive-content.js";
import { getSocialColors, getSocialIconSvg, readSocialUrl, readSocialsSettings, replaceSocials } from "../lib/socials.js";
import { GET } from "../app/api/social/[icon]/route.js";

const ROW =
	'<div data-socials=""><a href="https://facebook.com/embassy" data-network="facebook">Facebook</a><a href="https://instagram.com/embassy" data-network="instagram">Instagram</a><a data-network="tiktok">TikTok</a></div>';

test("a socials row keeps its settings and its icons' networks and links, checked", () => {
	assert.equal(cleanRichHtml(ROW), ROW);
	const styled = '<div data-socials="" data-align="left" data-shape="rounded" data-size="large" data-bg="brand" data-fg="#ffffff"><a href="https://x.com/e" data-network="x">X</a></div>';
	assert.equal(cleanRichHtml(styled), styled);
	assert.equal(
		cleanRichHtml('<div data-socials="" data-shape="star" data-bg="red" onclick="x"><a href="javascript:alert(1)" data-network="facebook">F</a><a href="https://e.com" data-network="myspace">M</a></div>'),
		'<div data-socials=""><a data-network="facebook">F</a><a href="https://e.com">M</a></div>'
	);
	assert.deepEqual(readSocialsSettings({}), { align: "center", shape: "circle", size: "medium", bg: null, fg: null });
	assert.equal(readSocialUrl("instagram", "instagram.com/embassy"), "https://instagram.com/embassy");
	assert.equal(readSocialUrl("email", "hello@example.com"), "mailto:hello@example.com");
	assert.equal(readSocialUrl("email", "not an address"), null);
	assert.equal(readSocialUrl("facebook", "javascript:alert(1)"), null);
	assert.equal(readSocialUrl("website", "localhost"), null);
});

test("emails draw the icons as linked pictures in the theme's colors, leaving out those without a link", () => {
	const theme = { preset: "garden", lightColors: { background: "#17157f", text: "#ffffff" } };
	const { html } = renderEmail({ format: "rich", html: `<p>Follow us</p>${ROW}`, subject: "S", newsletter: { name: "N", theme }, fontBaseUrl: "https://app.example.com" });
	assert.match(html, /<a href="https:\/\/facebook.com\/embassy" target="_blank" style="text-decoration:none;"><img src="https:\/\/app.example.com\/api\/social\/facebook.png\?shape=circle&amp;fg=17157f&amp;bg=ffffff" width="32" height="32" alt="Facebook"/);
	assert.match(html, /alt="Instagram"/);
	assert.doesNotMatch(html, /alt="TikTok"|data-socials|data-network/);
	assert.equal(renderEmail({ format: "rich", html: '<div data-socials=""><a data-network="tiktok">T</a></div>', subject: "S", newsletter: { name: "N" } }).html.includes("api/social"), false, "no links, no row");
});

test("each icon's colors: the theme's by default, its own, or each network's", () => {
	const theme = { text: "#ffffff", background: "#17157f" };
	const settings = (values) => readSocialsSettings(values);
	assert.deepEqual(getSocialColors(settings({}), "facebook", theme), { bg: "#ffffff", fg: "#17157f" });
	assert.deepEqual(getSocialColors(settings({ bg: "brand" }), "facebook", theme), { bg: "#0866ff", fg: "#ffffff" });
	assert.deepEqual(getSocialColors(settings({ bg: "brand" }), "snapchat", theme), { bg: "#fffc00", fg: "#000000" });
	assert.deepEqual(getSocialColors(settings({ shape: "none" }), "x", theme), { bg: null, fg: "#ffffff" });
	assert.deepEqual(getSocialColors(settings({ bg: "#111111", fg: "#eeeeee" }), "x", theme), { bg: "#111111", fg: "#eeeeee" });
});

test("the website draws the same pictures in the newsletter's colors", () => {
	const { html } = renderIssueBody({ format: "rich", html: ROW }, { preset: "garden", lightColors: { background: "#17157f", text: "#ffffff" } });
	assert.match(html, /<div data-socials><a href="https:\/\/facebook.com\/embassy" data-network="facebook"><img src="[^"]*\/api\/social\/facebook.png\?shape=circle&amp;fg=17157f&amp;bg=ffffff" width="32" height="32" alt="Facebook"/);
	assert.doesNotMatch(html, /TikTok/);
});

test("the icon route draws a PNG for a known network and colors only", async () => {
	const request = (path) => GET(new Request(`https://app.example.com/api/social/${path}`), { params: Promise.resolve({ icon: path.split("?")[0] }) });
	const ok = await request("facebook.png?shape=circle&fg=17157f&bg=ffffff");
	assert.equal(ok.status, 200);
	assert.equal(ok.headers.get("content-type"), "image/png");
	assert.match(ok.headers.get("cache-control"), /immutable/);
	const bytes = new Uint8Array(await ok.arrayBuffer());
	assert.deepEqual([...bytes.slice(1, 4)], [80, 78, 71], "a PNG");
	assert.equal((await request("email.png?shape=none&fg=ffffff")).status, 200);
	for (const bad of ["myspace.png?shape=circle&fg=000000&bg=ffffff", "x.png?shape=star&fg=000000&bg=ffffff", "x.png?shape=circle&fg=red&bg=ffffff", "x.png?shape=circle&fg=000000", 'x.png?shape=circle&fg=000000&bg=fff"/>']) {
		assert.equal((await request(bad)).status, 404, bad);
	}
	assert.match(getSocialIconSvg({ network: "website", shape: "circle", bg: "#ffffff", fg: "#000000" }), /stroke="#000000"/);
});

test("in the editor, a row keeps its icons and settings, an icon's link only once it reads as one", () => {
	const schema = getSchema([StarterKit, Socials]);
	const row = schema.node("socials", {
		icons: [
			{ network: "facebook", url: "facebook.com/embassy" },
			{ network: "tiktok", url: "" },
		],
		shape: "square",
	});
	assert.deepEqual(schema.nodes.socials.spec.toDOM(row), [
		"div",
		{ "data-socials": "", "data-shape": "square" },
		["a", { "data-network": "facebook", href: "https://facebook.com/embassy" }, "Facebook"],
		["a", { "data-network": "tiktok" }, "TikTok"],
	]);
	assert.deepEqual(getStarterIcons(["https://www.instagram.com/embassy", "https://embassy.example.com"]), [
		{ network: "instagram", url: "https://www.instagram.com/embassy" },
		{ network: "website", url: "https://embassy.example.com" },
	]);
	assert.deepEqual(getStarterIcons([]).map(({ network }) => network), ["facebook", "instagram", "tiktok"]);
	assert.equal(replaceSocials("<p>none</p>", () => "x"), "<p>none</p>");
});
