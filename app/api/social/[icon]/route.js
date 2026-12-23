import sharp from "sharp";
import { SOCIAL_SHAPES, getSocialIconSvg, isSocialNetwork } from "@/lib/socials";

const HEX = /^[0-9a-f]{6}$/i;
// Three times the largest icon (lib/socials.js SOCIAL_SIZES), for sharp screens.
const PICTURE_SIZE = 120;

// A social icon's picture for emails and the website (lib/socials.js): a network's mark in a color on a shape in
// another, as a PNG, since mail apps don't show SVG. Every input is checked against a short list or a hex color, so a
// request can only ask for one of a few thousand pictures, each the same forever: browsers, mail apps' image proxies
// and Vercel's cache keep it.
export async function GET(request, { params }) {
	const { icon } = await params;
	const network = String(icon).replace(/\.png$/, "");
	const query = new URL(request.url).searchParams;
	const shape = query.get("shape") ?? "circle";
	const fg = query.get("fg") ?? "";
	const bg = query.get("bg");
	const isBare = shape === "none";
	if (!isSocialNetwork(network) || !SOCIAL_SHAPES.includes(shape) || !HEX.test(fg) || (!isBare && !HEX.test(bg ?? ""))) {
		return new Response("Not found", { status: 404 });
	}
	const svg = getSocialIconSvg({ network, shape, fg: `#${fg}`, bg: isBare ? null : `#${bg}` }, PICTURE_SIZE);
	const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
	return new Response(png, {
		headers: {
			"Content-Type": "image/png",
			"Cache-Control": "public, max-age=31536000, immutable",
			"CDN-Cache-Control": "public, max-age=31536000, immutable",
		},
	});
}
