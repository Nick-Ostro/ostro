import { Node } from "@tiptap/core";
import { getSocialPlatform } from "@/lib/social";
import { getSocialNetwork } from "@/lib/social-icons";
import { MAX_SOCIAL_ICONS, SOCIAL_DEFAULTS, isSocialNetwork, readSocialUrl, readSocialsSettings } from "@/lib/socials";

// The icons a new socials block starts with when the newsletter has no social links of its own.
export const STARTER_NETWORKS = ["facebook", "instagram", "tiktok"];

// A row of social icons (lib/socials.js): icons, { network, url } in order, a url as typed until it reads as a link,
// and the row's alignment, shape, size and colors, each null for the default. Its node view and toolbar are
// components/BlockSocials.jsx.
export const Socials = Node.create({
	name: "socials",
	group: "block",
	atom: true,
	selectable: true,

	addAttributes() {
		const setting = (key) => ({
			default: null,
			parseHTML: (element) => {
				const value = readSocialsSettings({ [key]: element.getAttribute(`data-${key}`) })[key];
				return value === SOCIAL_DEFAULTS[key] ? null : value;
			},
			renderHTML: () => ({}),
		});
		return {
			icons: {
				default: [],
				parseHTML: (element) =>
					[...element.querySelectorAll("a[data-network]")]
						.map((link) => ({ network: link.getAttribute("data-network"), url: link.getAttribute("href") ?? "" }))
						.filter(({ network }) => isSocialNetwork(network))
						.slice(0, MAX_SOCIAL_ICONS),
				renderHTML: () => ({}),
			},
			align: setting("align"),
			shape: setting("shape"),
			size: setting("size"),
			bg: setting("bg"),
			fg: setting("fg"),
		};
	},

	parseHTML() {
		return [{ tag: "div[data-socials]" }];
	},

	renderHTML({ node }) {
		return ["div", getSocialsDomAttributes(node.attrs), ...node.attrs.icons.map(toLink)];
	},

	addCommands() {
		return {
			// icons: what it starts with, else the newsletter's own social links (components/BlockSocials.jsx).
			insertSocials:
				(icons = getStarterIcons(this.options?.newsletter?.socialLinks)) =>
				({ chain }) =>
					chain()
						.insertContent({ type: this.name, attrs: { icons } })
						.run(),
		};
	},
});

// The row's <div> attributes, defaults left out, as the cleaner keeps them.
export function getSocialsDomAttributes(attrs) {
	const settings = readSocialsSettings(attrs);
	const attributes = { "data-socials": "" };
	for (const key of ["align", "shape", "size"]) {
		if (settings[key] !== SOCIAL_DEFAULTS[key]) attributes[`data-${key}`] = settings[key];
	}
	if (settings.bg) attributes["data-bg"] = settings.bg;
	if (settings.fg) attributes["data-fg"] = settings.fg;
	return attributes;
}

// An icon as a link, its address only once it reads as one: emails and the website leave out an icon without.
function toLink({ network, url }) {
	const href = readSocialUrl(network, url);
	return ["a", { "data-network": network, ...(href && { href }) }, getSocialNetwork(network)?.label ?? network];
}

// What a new socials block starts with: the newsletter's own social links, each on its network's icon, or a few empty
// ones to fill in.
export function getStarterIcons(socialLinks = []) {
	const icons = socialLinks
		.map((url) => {
			const platform = getSocialPlatform(url);
			const network = platform && isSocialNetwork(platform.id) ? platform.id : "website";
			return { network, url };
		})
		.slice(0, MAX_SOCIAL_ICONS);
	return icons.length > 0 ? icons : STARTER_NETWORKS.map((network) => ({ network, url: "" }));
}
