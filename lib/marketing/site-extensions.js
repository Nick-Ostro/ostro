import { siteExtensions as openSource } from "../site-extensions.js";

// Ostro's marketing site: the landing page on ostro.email, with the plans. Everything else is the open
// source's (lib/site-extensions.js describes each).
const SITE_HOST = "ostro.email";
export const LANDING_PATH = "/landing";
export const WAITLIST_ADMIN_PATH = "/admin/waitlist";

export const siteExtensions = {
	...openSource,
	landingPath: LANDING_PATH,
	siteHost: SITE_HOST,
	publicPages: ["/terms", "/privacy"],
	headerLinks: [
		{ href: "/#features", label: "Features" },
		{ href: "/#pricing", label: "Pricing" },
	],
	headerAction: { href: "/signin", label: "Get started" },
	footer: {
		tagline: "Email marketing for businesses that want their emails read. Made in Malta.",
		columns: [
			{
				title: "Product",
				links: [
					{ href: "/#features", label: "Features" },
					{ href: "/#pricing", label: "Pricing" },
					{ href: "/help", label: "Help" },
					{ href: "/docs", label: "API and MCP" },
				],
			},
			{
				title: "Ostro Email",
				links: [
					{ href: "mailto:hello@ostro.email", label: "Contact", isExternal: true },
					{ href: "/terms", label: "Terms" },
					{ href: "/privacy", label: "Privacy" },
					{ href: "/signin", label: "Sign in" },
					// The AGPL asks Ostro to offer its users the code it runs.
					{ href: "https://github.com/Nick-Ostro/ostro", label: "Source code", isExternal: true },
				],
			},
		],
		company: null,
	},
	// SIGNUPS=waitlist in the environment closes sign-ups to new addresses; anything else lets anyone sign up. Who joined
	// the waitlist before stays at /admin/waitlist.
	isWaitlist: () => process.env.SIGNUPS === "waitlist",
	adminLinks: [{ href: WAITLIST_ADMIN_PATH, label: "Waitlist" }],
};
