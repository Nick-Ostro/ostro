import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { anonymous, as, catchNotFound, catchRedirect, form, platformEmails, signIn, startTestApp, waitOutCodeCooldown, withEnv } from "./helpers/app.mjs";

// Ostro's landing page on its own host, the waitlist it took, sign-ups while they're closed, and Checkout while it's
// paused.
let app;
let m;
let admin;

before(async () => {
	app = await startTestApp({ ADMIN_EMAILS: "ops@example.com" });
	m = {
		proxy: (await import("../proxy.js")).proxy,
		NextRequest: (await import("next/server")).NextRequest,
		waitlist: await import("../lib/waitlist.js"),
		checkout: await import("../app/(account)/billing/checkout/route.js"),
		LandingPage: (await import("../app/(site)/landing/page.js")).default,
		WaitlistPage: (await import("../app/admin/waitlist/page.js")).default,
		signin: await import("../app/signin/actions.js"),
		auth: await import("../lib/auth.js"),
		WaitlistEntry: (await import("../models/WaitlistEntry.js")).default,
		siteExtensions: (await import("@/lib/site-extensions")).siteExtensions,
	};
	admin = await signIn("ops@example.com");
});

after(() => app?.stop());

function visit(path, host) {
	return m.proxy(new m.NextRequest(new URL(path, `http://${host}`), { headers: { host } }));
}

function outcome(response) {
	const rewrite = response.headers.get("x-middleware-rewrite");
	if (rewrite) return { rewrite: new URL(rewrite).pathname };
	if (response.headers.get("x-middleware-next")) return { next: true };
	return { status: response.status, location: response.headers.get("location") };
}


test("ostro.email shows the landing page and the help center; the app's pages go on to the app's host, and www. to the bare host", async () => {
	assert.equal(m.siteExtensions.siteHost, "ostro.email");
	assert.deepEqual(outcome(await visit("/", "ostro.email")), { rewrite: "/landing" });
	assert.deepEqual(outcome(await visit("/landing", "ostro.email")), { status: 308, location: "http://ostro.email/" });
	for (const path of ["/help", "/help/writing", "/docs", "/terms", "/privacy", "/robots.txt", "/sitemap.xml", "/favicon.ico"]) {
		assert.deepEqual(outcome(await visit(path, "ostro.email")), { next: true }, path);
	}
	assert.deepEqual(outcome(await visit("/campaigns?tab=sent", "ostro.email")), { status: 307, location: "http://localhost:3000/campaigns?tab=sent" });
	assert.deepEqual(outcome(await visit("/signin", "ostro.email")), { status: 307, location: "http://localhost:3000/signin" });
	assert.deepEqual(outcome(await visit("/help?q=1", "www.ostro.email")), { status: 308, location: "https://ostro.email/help?q=1" });
	assert.deepEqual(outcome(await visit("/", "localhost:3000")), { rewrite: "/landing" }, "the app's host keeps its own landing page for signed-out visitors");
	assert.deepEqual(outcome(await visit("/", "news.example.com")), { status: 404, location: null }, "a newsletter's domain is still its own");
});

test("the landing page shows the plans as billing prices them, and every call to action signs up", async () => {
	const { PLANS, getPrice } = await import("../lib/plans.js");
	const { formatNumber } = await import("../lib/format.js");
	const html = renderToStaticMarkup(createElement(m.LandingPage));
	for (const plan of PLANS) {
		assert.ok(html.includes(`€${formatNumber(plan.monthlyPrice)}`), plan.id);
		assert.ok(html.includes(`€${formatNumber(getPrice(plan, "year"))} a year`), plan.id);
		assert.ok(html.includes(`${formatNumber(plan.emailsPerMonth)} emails a month`), plan.id);
	}
	assert.doesNotMatch(html, /<form|waitlist/i);
	assert.equal((html.match(/href="\/signin"/g) ?? []).length, PLANS.length + 2, "the hero, each plan and the band at the end");
	assert.equal((html.match(/Get started for free/g) ?? []).length, PLANS.length + 2);
	assert.deepEqual(m.siteExtensions.headerAction, { href: "/signin", label: "Get started" });
	assert.match(html, /root\.dataset\.forcedMode="light"/, "light, whatever the visitor's device");
	assert.match(html, /data-smooth-scroll/, "its links glide");
	assert.match(html, /id="how-it-works"/);
	assert.equal((html.match(/>Step \d</g) ?? []).length, 8, "a card for each step");
	const [, video, poster] = html.match(/<video src="([^"]+)" poster="([^"]+)"/);
	for (const path of [video, poster]) assert.ok(existsSync(`public${path}`), path);
	assert.match(html, /<video[^>]*preload="none"/, "nothing downloads before it's on screen");
	assert.match(html, /aria-label="Play the video"/, "it can be stopped and started");
	const { config } = await import("../proxy.js");
	assert.doesNotMatch(video, new RegExp(`^${config.matcher[0]}$`), "served as a file, not sent to the app's host");
	assert.match(html, /aria-roledescription="carousel"/);
	assert.equal((html.match(/aria-label="Card \d"/g) ?? []).length, 5, "a dot for each card");
	assert.match(html, /aria-label="Previous"[\s\S]*aria-label="Next"/);
});

test("the admins see who joined the waitlist, newest first; nobody else does", async () => {
	await m.waitlist.addToWaitlist("reader@example.com");
	await new Promise((resolve) => setTimeout(resolve, 5));
	await m.waitlist.addToWaitlist("newest@example.com");
	assert.equal(await m.waitlist.addToWaitlist("reader@example.com"), false, "once each");
	const html = renderToStaticMarkup(await as(admin, () => m.WaitlistPage()));
	assert.ok(html.indexOf("newest@example.com") < html.indexOf("reader@example.com"));
	assert.deepEqual(m.siteExtensions.adminLinks, [{ href: "/admin/waitlist", label: "Waitlist" }]);
	const customer = await signIn("customer@example.com");
	assert.equal(await as(customer, () => catchNotFound(m.WaitlistPage())), true);
	assert.equal(await anonymous(() => catchNotFound(m.WaitlistPage())), true);
});

test("while PLAN_PURCHASES=paused, choosing a plan opens the billing page, which says plans open soon, and change_plan refuses", async () => {
	const buyer = await signIn("buyer@example.com");
	const choose = () => as(buyer, () => catchRedirect(m.checkout.GET(new Request("http://localhost:3000/billing/checkout?plan=starter&interval=month"))));
	await withEnv({ PLAN_PURCHASES: "paused" }, async () => {
		assert.equal(await choose(), "/billing?interval=month&error=paused");
		const { runAction } = await import("../lib/actions/run-action.js");
		const { account, user } = await as(buyer, () => m.auth.requireAccount());
		await assert.rejects(runAction("change_plan", { account, user, input: { plan: "starter" }, via: "dashboard" }), { code: "unavailable", message: /Plans open soon/ });
	});
});

test("while SIGNUPS=waitlist, new addresses get no code, and those with an account, an invitation or admin rights sign in as before", async () => {
	const existing = await signIn("existing@example.com");
	await withEnv({ SIGNUPS: "waitlist" }, async () => {
		const ask = (email) => {
			waitOutCodeCooldown(email);
			return as({ jar: new Map(), ip: "198.51.100.95" }, () => m.signin.sendSigninCode(null, form({ email })));
		};
		const emailsBefore = platformEmails.length;
		assert.deepEqual(await ask("stranger@example.com"), { error: m.auth.WAITLIST_MESSAGE });
		assert.equal(platformEmails.length, emailsBefore);

		assert.deepEqual(await ask(existing.email), { email: existing.email });
		assert.deepEqual(await ask("ops@example.com"), { email: "ops@example.com" });

		await mongoose.connection.db.collection("teammembers").insertOne({
			accountId: new mongoose.Types.ObjectId(admin.accountId),
			newsletterId: new mongoose.Types.ObjectId(),
			name: "Pal",
			email: "invited@example.com",
			role: "member",
			removedAt: null,
			joinedAt: null,
		});
		assert.equal(await m.auth.canJoinDuringWaitlist("invited@example.com"), true);
		assert.equal(await m.auth.canJoinDuringWaitlist("stranger@example.com"), false);
		const invited = await signIn("invited@example.com");
		assert.ok(invited.accountId, "an invited address opens its account");

		await assert.rejects(signIn("stranger@example.com"), "no account opens for a new address, whatever the route");
	});
	assert.ok((await signIn("stranger@example.com")).accountId, "with the waitlist off, anyone signs up");
});
