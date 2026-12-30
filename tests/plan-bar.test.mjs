import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { as, signIn, startTestApp } from "./helpers/app.mjs";

// The bar asking an account without a plan to pick one has a close button, and closed it stays closed for the
// account only.
let app;
let m;

before(async () => {
	app = await startTestApp();
	m = {
		welcome: await import("../app/welcome/actions.js"),
		Account: (await import("../models/Account.js")).default,
		BannerPlan: (await import("../components/BannerPlan.jsx")).default,
		ButtonClosePlanBar: (await import("../components/ShellBannerPlan.jsx")).ButtonClosePlanBar,
		layout: await import("../components/LayoutDashboard.jsx"),
	};
});

after(() => app?.stop());

function contains(element, type) {
	if (!element || typeof element !== "object") return false;
	if (Array.isArray(element)) return element.some((child) => contains(child, type));
	return element.type === type || contains(element.props?.children, type);
}

async function readClosedAt(accountId) {
	return (await m.Account.findById(accountId).lean()).dismissedNudges?.planBar ?? null;
}

test("the bar has a close button, and closing keeps it hidden for that account alone", async () => {
	const previous = process.env.OSTRO_CLOUD;
	process.env.OSTRO_CLOUD = "true";
	try {
		const owner = await signIn("plan-bar-owner@example.com");
		const other = await signIn("plan-bar-other@example.com");
		const account = await m.Account.findById(owner.accountId).lean();
		const bar = m.layout.BannerAccount({ account, hasPlan: false, plans: [] });
		assert.equal(bar.type, m.BannerPlan, "shown before it's closed");
		assert.ok(contains(m.BannerPlan({ account, plans: [] }), m.ButtonClosePlanBar), "with a close button");

		assert.deepEqual(await as(owner, () => m.welcome.dismissPlanBar()), { ok: true });
		const closedAt = await readClosedAt(owner.accountId);
		assert.ok(closedAt instanceof Date);
		await as(owner, () => m.welcome.dismissPlanBar());
		assert.equal((await readClosedAt(owner.accountId)).getTime(), closedAt.getTime(), "closed once, when it first went");
		assert.equal(await readClosedAt(other.accountId), null, "another account still sees it");

		const closed = await m.Account.findById(owner.accountId).lean();
		assert.equal(m.layout.BannerAccount({ account: closed, hasPlan: false, plans: [] }), null, "gone for good");
	} finally {
		if (previous === undefined) delete process.env.OSTRO_CLOUD;
		else process.env.OSTRO_CLOUD = previous;
	}
});
