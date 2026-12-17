import assert from "node:assert/strict";
import { test } from "node:test";
import { CROP_SHAPES, clampCropArea, getCroppedType, getCroppedWidth, toPixelArea } from "../lib/crop-picture.js";

test("a crop stays inside the picture, in whole pixels", () => {
	const natural = { width: 1200, height: 800 };
	assert.deepEqual(clampCropArea({ x: 10.4, y: 20.6, width: 500.5, height: 300.2 }, natural), { x: 10, y: 21, width: 501, height: 300 });
	assert.deepEqual(clampCropArea({ x: -5, y: -5, width: 2000, height: 2000 }, natural), { x: 0, y: 0, width: 1200, height: 800 });
	assert.deepEqual(clampCropArea({ x: 1199.6, y: 900, width: 0, height: 0 }, natural), { x: 1199, y: 799, width: 1, height: 1 });
});

test("the cropped picture keeps the width it was given in the issue, unless it's narrower now", () => {
	assert.equal(getCroppedWidth(400, 600), 400);
	assert.equal(getCroppedWidth(600, 250), 250, "a small part of the picture isn't stretched");
	assert.equal(getCroppedWidth(0, 600), 600, "a picture without a width takes the email's");
});

test("JPEGs stay JPEG and the rest become PNG, and the shapes start with the picture's own", () => {
	assert.equal(getCroppedType("https://example.com/a/photo.jpg"), "image/jpeg");
	assert.equal(getCroppedType("https://example.com/a/photo.JPEG?x=1"), "image/jpeg");
	assert.equal(getCroppedType("https://example.com/a/logo.png"), "image/png");
	assert.equal(getCroppedType("https://example.com/a/funny.gif"), "image/png");
	assert.deepEqual(CROP_SHAPES.slice(0, 2).map(({ value, aspect }) => [value, aspect]), [["free", null], ["original", null]]);
	assert.ok(CROP_SHAPES.slice(2).every(({ aspect }) => aspect > 0));
});

test("a crop drawn with the handles, in shares of the picture, is read in its own pixels", () => {
	assert.deepEqual(toPixelArea({ unit: "%", x: 10, y: 25, width: 50, height: 50 }, { width: 1000, height: 600 }), { x: 100, y: 150, width: 500, height: 300 });
	assert.deepEqual(toPixelArea({ unit: "%", x: 90, y: 90, width: 30, height: 30 }, { width: 100, height: 100 }), { x: 90, y: 90, width: 10, height: 10 });
});
