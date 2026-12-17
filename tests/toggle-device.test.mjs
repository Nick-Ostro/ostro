import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ToggleDevice from "../components/ToggleDevice.jsx";

test("the editor's width toggle says which one is on", () => {
	const html = renderToStaticMarkup(createElement(ToggleDevice, { value: "desktop", onChange: () => {} }));
	assert.match(html, /role="radiogroup" aria-label="Editor width"/);
	assert.match(html, /aria-checked="true" aria-label="Desktop"/);
	assert.match(html, /aria-checked="false" aria-label="Mobile"/);
});
