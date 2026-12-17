import { prepareImage, uploadImage } from "./upload-image.js";

// An issue's picture cropped from its toolbar (components/DialogCropPicture.jsx), to any shape, unlike a profile
// picture's square (lib/crop-image.js). Free is any shape the handles make, Original the picture's own.
export const CROP_SHAPES = [
	{ value: "free", label: "Free", aspect: null },
	{ value: "original", label: "Original", aspect: null },
	{ value: "square", label: "Square", aspect: 1 },
	{ value: "wide", label: "16:9", aspect: 16 / 9 },
	{ value: "classic", label: "4:3", aspect: 4 / 3 },
	{ value: "portrait", label: "4:5", aspect: 4 / 5 },
];

// A crop area in the picture's own pixels, whole and within it, at least one pixel each way.
export function clampCropArea(area, natural) {
	const x = Math.max(0, Math.min(Math.round(area.x), natural.width - 1));
	const y = Math.max(0, Math.min(Math.round(area.y), natural.height - 1));
	const width = Math.max(1, Math.min(Math.round(area.width), natural.width - x));
	const height = Math.max(1, Math.min(Math.round(area.height), natural.height - y));
	return { x, y, width, height };
}

// A crop in shares of the picture (react-image-crop's percent crop) as an area in its own pixels.
export function toPixelArea(percent, natural) {
	return clampCropArea(
		{
			x: (percent.x / 100) * natural.width,
			y: (percent.y / 100) * natural.height,
			width: (percent.width / 100) * natural.width,
			height: (percent.height / 100) * natural.height,
		},
		natural
	);
}

// The picture's width in the issue after a crop: what it was given, unless the cropped picture is narrower in the
// email than that.
export function getCroppedWidth(currentWidth, displayWidth) {
	return currentWidth > 0 ? Math.min(currentWidth, displayWidth) : displayWidth;
}

// JPEGs stay JPEG; anything else becomes PNG, a GIF too: a crop can't keep its animation.
export function getCroppedType(src) {
	return /\.jpe?g(?:$|[?#])/i.test(src) ? "image/jpeg" : "image/png";
}

// The part of the picture at src inside area, drawn at its full size and uploaded as a new image, scaled down like any
// upload: its { url, width, height }.
export async function cropPicture(src, area) {
	const picture = new Image();
	// The images' storage lets any site read them, so the canvas can export what it draws.
	picture.crossOrigin = "anonymous";
	picture.src = src;
	await picture.decode().catch(() => {
		throw new Error("Couldn't load this image to crop it");
	});
	const crop = clampCropArea(area, { width: picture.naturalWidth, height: picture.naturalHeight });
	const canvas = document.createElement("canvas");
	canvas.width = crop.width;
	canvas.height = crop.height;
	const context = canvas.getContext("2d");
	const type = getCroppedType(src);
	if (type === "image/jpeg") {
		context.fillStyle = "#ffffff";
		context.fillRect(0, 0, crop.width, crop.height);
	}
	context.drawImage(picture, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
	const blob = await new Promise((resolve, reject) => {
		try {
			canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("Couldn't crop this image"))), type, 0.92);
		} catch {
			reject(new Error("This image can't be cropped here. Upload it again, then crop it"));
		}
	});
	const base = decodeURIComponent(src.split(/[?#]/)[0].split("/").pop() || "image").replace(/\.[^.]+$/, "");
	const prepared = await prepareImage(new File([blob], `${base}-cropped.${type === "image/jpeg" ? "jpg" : "png"}`, { type }));
	return { url: await uploadImage(prepared.file), width: prepared.width, height: prepared.height };
}
