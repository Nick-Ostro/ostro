import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { anonymous, as, catchNotFound, form, platformEmails, signIn, startTestApp, waitOutCodeCooldown, withEnv } from "./helpers/app.mjs";

// Ostro's landing page on its own host, its waitlist, and sign-ups while the waitlist is on.
let app;
let m;
let admin;

before(async () => {
	app = await startTestApp({ ADMIN_EMAILS: "ops@example.com" });
	m = {
		proxy: (await import("../proxy.js")).proxy,
		NextRequest: (await import("next/server")).NextRequest,
		landing: await import("../app/(site)/landing/actions.js"),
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

const join = (email, ip = "198.51.100.90") => as({ jar: new Map(), ip }, () => m.landing.joinWaitlist(null, form({ email })));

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

test("the landing page shows the plans as billing prices them, with the waitlist", async () => {
	const { PLANS, getPrice } = await import("../lib/plans.js");
	const { formatNumber } = await import("../lib/format.js");
	const html = renderToStaticMarkup(createElement(m.LandingPage));
	for (const plan of PLANS) {
		assert.ok(html.includes(`€${formatNumber(plan.monthlyPrice)}`), plan.id);
		assert.ok(html.includes(`€${formatNumber(getPrice(plan, "year"))} a year`), plan.id);
		assert.ok(html.includes(`${formatNumber(plan.emailsPerMonth)} emails a month`), plan.id);
	}
	assert.equal((html.match(/<form/g) ?? []).length, 2, "at the top and at the end");
	assert.equal((html.match(/href="#waitlist"/g) ?? []).length, PLANS.length);
	assert.match(html, /id="waitlist"/);
});

test("joining the waitlist keeps each address once and says the same either way, suggests a fix for a typo, and is limited per network", async () => {
	assert.deepEqual(await join("Reader@Example.com"), { joined: "reader@example.com" });
	assert.deepEqual(await join("reader@example.com", "198.51.100.91"), { joined: "reader@example.com" });
	assert.equal(await m.WaitlistEntry.countDocuments({ email: "reader@example.com" }), 1);
	assert.deepEqual(await join("not an email"), { error: "Enter a valid email" });
	assert.deepEqual(await join("jane@gmial.com", "198.51.100.92"), { error: "Did you mean jane@gmail.com?", value: "jane@gmail.com" });
	assert.equal(await m.WaitlistEntry.countDocuments({ email: "jane@gmial.com" }), 0);

	for (let index = 0; index < 5; index++) assert.ok((await join(`busy${index}@example.com`, "198.51.100.93")).joined);
	assert.deepEqual(await join("busy5@example.com", "198.51.100.93"), { error: "Too many tries. Try again in an hour." });
	assert.equal(await m.WaitlistEntry.countDocuments({ email: "busy5@example.com" }), 0);
});

test("the admins see the waitlist, newest first; nobody else does", async () => {
	await join("newest@example.com", "198.51.100.94");
	const html = renderToStaticMarkup(await as(admin, () => m.WaitlistPage()));
	assert.ok(html.indexOf("newest@example.com") < html.indexOf("reader@example.com"));
	assert.deepEqual(m.siteExtensions.adminLinks, [{ href: "/admin/waitlist", label: "Waitlist" }]);
	const customer = await signIn("customer@example.com");
	assert.equal(await as(customer, () => catchNotFound(m.WaitlistPage())), true);
	assert.equal(await anonymous(() => catchNotFound(m.WaitlistPage())), true);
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
