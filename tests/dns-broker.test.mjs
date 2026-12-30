import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { handle } from "../dns-broker/broker.js";

// Ostro Email's DNS helper (dns-broker/), against a pretend Cloudflare and Vercel.
const SECRET = "test-broker-secret";
const ENV = {
	DNS_BROKER_SECRET: SECRET,
	SHARED_DOMAIN: "sendostro.example",
	CLOUDFLARE_API_TOKEN: "cf-token",
	CLOUDFLARE_ZONE_ID: "zone1",
	APP_VERCEL_TOKEN: "vercel-token",
	APP_TEAM_ID: "team_1",
	APP_PROJECT_ID: "prj_app",
	DAILY_RECORD_CAP: "6",
};

function sign(body, now = Date.now(), secret = SECRET) {
	const timestamp = String(Math.floor(now / 1000));
	return { "x-ostro-timestamp": timestamp, "x-ostro-signature": `sha256=${createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}` };
}

let nextId = 0;
function fakeServices({ failOn = null, vercelDomains = new Map() } = {}) {
	const records = new Map();
	const calls = [];
	const fetchImpl = async (url, init = {}) => {
		const { pathname, searchParams } = new URL(url);
		const method = init.method ?? "GET";
		calls.push({ method, pathname, body: init.body ? JSON.parse(init.body) : null, auth: init.headers?.authorization });
		const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
		if (url.startsWith("https://api.cloudflare.com/")) {
			const [, id] = pathname.match(/dns_records\/?([0-9a-f]*)$/) ?? [];
			if (method === "GET" && !id) {
				const prefix = searchParams.get("comment.startswith") ?? "";
				return json(200, { success: true, result: [...records.values()].filter((record) => record.comment?.startsWith(prefix)) });
			}
			if (method === "GET") return records.has(id) ? json(200, { success: true, result: records.get(id) }) : json(404, { success: false, errors: [{ message: "not found" }] });
			if (method === "POST") {
				const body = JSON.parse(init.body);
				if (failOn && body.name === failOn) return json(400, { success: false, errors: [{ message: "bad record" }] });
				const record = { ...body, id: (++nextId).toString(16).padStart(32, "0"), created_on: new Date().toISOString() };
				records.set(record.id, record);
				return json(200, { success: true, result: record });
			}
			if (method === "DELETE") {
				records.delete(id);
				return json(200, { success: true, result: { id } });
			}
		}
		if (url.startsWith("https://api.vercel.com/")) {
			const host = decodeURIComponent(pathname.split("/").pop());
			if (method === "POST") {
				const { name } = JSON.parse(init.body);
				if (vercelDomains.get(name) === "elsewhere") return json(409, { error: { code: "domain_already_in_use", message: "in use" } });
				vercelDomains.set(name, "here");
				return json(200, { name, verified: true, verification: [] });
			}
			if (method === "DELETE") return vercelDomains.delete(host) ? json(200, {}) : json(404, { error: { code: "not_found" } });
		}
		return json(500, { error: "unexpected" });
	};
	return { records, calls, fetchImpl, vercelDomains };
}

function call(payload, { services, env = ENV, headers, now = Date.now() } = {}) {
	const body = typeof payload === "string" ? payload : JSON.stringify(payload);
	return handle({ method: "POST", headers: headers ?? sign(body, now), body, env, fetchImpl: services.fetchImpl, now });
}

const SLUG_RECORDS = [
	{ type: "CNAME", name: "abc._domainkey.cinema.sendostro.example", value: "abc.dkim.amazonses.com" },
	{ type: "MX", name: "bounce.cinema.sendostro.example", value: "10 feedback-smtp.eu-north-1.amazonses.com" },
	{ type: "TXT", name: "bounce.cinema.sendostro.example", value: "v=spf1 include:amazonses.com ~all" },
	{ type: "CNAME", name: "cinema.sendostro.example", value: "cname.vercel-dns.com" },
];

test("only the app's signed, fresh requests are answered", async () => {
	const services = fakeServices();
	const body = JSON.stringify({ action: "create", slug: "cinema", records: SLUG_RECORDS });
	assert.equal((await handle({ method: "GET", env: ENV, fetchImpl: services.fetchImpl })).status, 405);
	assert.equal((await call(body, { services, headers: {} })).status, 401, "unsigned");
	assert.equal((await call(body, { services, headers: sign(body, Date.now(), "wrong") })).status, 401, "another secret");
	assert.equal((await call(body, { services, headers: sign(body, Date.now() - 10 * 60_000) })).status, 401, "10 minutes old");
	assert.equal((await call(body, { services, headers: sign(`${body} `) })).status, 401, "a body changed after signing");
	assert.equal((await call(body, { services, env: { ...ENV, APP_VERCEL_TOKEN: "" } })).status, 503, "a helper without its tokens");
	assert.equal(services.calls.length, 0, "none of them reached Cloudflare or Vercel");
});

test("create publishes a slug's records unproxied and tagged, answers their ids in order, and puts its website on the app's project", async () => {
	const services = fakeServices();
	const { status, body } = await call({ action: "create", slug: "cinema", records: SLUG_RECORDS }, { services });
	assert.equal(status, 200);
	assert.equal(body.ids.length, 4);
	const made = body.ids.map((id) => services.records.get(id));
	assert.deepEqual(made.map(({ type, name }) => [type, name]), SLUG_RECORDS.map(({ type, name }) => [type, name]));
	assert.ok(made.every(({ proxied, comment }) => proxied === false && comment === "ostro:cinema"));
	assert.deepEqual([made[1].content, made[1].priority], ["feedback-smtp.eu-north-1.amazonses.com", 10]);
	assert.equal(services.vercelDomains.get("cinema.sendostro.example"), "here");
	assert.ok(services.calls.filter(({ pathname }) => pathname.includes("/dns_records")).every(({ auth }) => auth === "Bearer cf-token"));
});

test("create refuses records outside the slug, wrong types and bad slugs, and stops at the daily cap", async () => {
	const services = fakeServices();
	for (const records of [
		[{ type: "CNAME", name: "evil.sendostro.example", value: "x.example.com" }],
		[{ type: "CNAME", name: "cinema.sendostro.example.evil.com", value: "x.example.com" }],
		[{ type: "A", name: "cinema.sendostro.example", value: "1.2.3.4" }],
		[{ type: "MX", name: "bounce.cinema.sendostro.example", value: "feedback-smtp.example.com" }],
		[],
	]) {
		assert.equal((await call({ action: "create", slug: "cinema", records }, { services })).status, 400, JSON.stringify(records));
	}
	assert.equal((await call({ action: "create", slug: "Bad_Slug", records: SLUG_RECORDS }, { services })).status, 400);
	assert.equal(services.records.size, 0);

	assert.equal((await call({ action: "create", slug: "cinema", records: SLUG_RECORDS }, { services })).status, 200);
	const over = await call({ action: "create", slug: "hotel", records: SLUG_RECORDS.map((record) => ({ ...record, name: record.name.replace("cinema", "hotel") })) }, { services });
	assert.equal(over.status, 429, "4 + 4 records over a cap of 6");
	assert.equal(services.records.size, 4);
});

test("create is all or none: a record Cloudflare refuses takes back the ones made before it", async () => {
	const services = fakeServices({ failOn: "bounce.cinema.sendostro.example" });
	const { status } = await call({ action: "create", slug: "cinema", records: SLUG_RECORDS }, { services });
	assert.equal(status, 502);
	assert.equal(services.records.size, 0);
	assert.equal(services.vercelDomains.size, 0, "no website without its records");
});

test("delete removes only the slug's own records, and takes its website off the app's project", async () => {
	const services = fakeServices();
	const cinema = (await call({ action: "create", slug: "cinema", records: SLUG_RECORDS }, { services })).body.ids;
	const hotel = (await call({ action: "create", slug: "hotel", records: [{ type: "TXT", name: "x.hotel.sendostro.example", value: "keep" }] }, { services, env: { ...ENV, DAILY_RECORD_CAP: "50" } })).body.ids;
	const { status, body } = await call({ action: "delete", slug: "cinema", ids: [...cinema, ...hotel, "f".repeat(32)] }, { services });
	assert.equal(status, 200);
	assert.deepEqual(body.deleted, cinema);
	assert.ok(services.records.has(hotel[0]), "another slug's record stays");
	assert.equal(services.vercelDomains.has("cinema.sendostro.example"), false);
	assert.equal((await call({ action: "delete", slug: "cinema", ids: ["not-an-id"] }, { services })).status, 400);
});

test("attach and detach put a customer's own website host on the app's project, never Ostro's own hosts", async () => {
	const services = fakeServices({ vercelDomains: new Map([["taken.example.com", "elsewhere"]]) });
	assert.deepEqual(await call({ action: "attach", host: "News.Example.com." }, { services }), { status: 200, body: { verified: true, verification: [] } });
	assert.equal((await call({ action: "attach", host: "taken.example.com" }, { services })).status, 409);
	for (const host of ["ostro.email", "app.ostro.email", "sendostro.example", "cinema.sendostro.example", "not a host", ""]) {
		assert.equal((await call({ action: "attach", host }, { services })).status, 400, host);
		assert.equal((await call({ action: "detach", host }, { services })).status, 400, host);
	}
	assert.deepEqual((await call({ action: "detach", host: "news.example.com" }, { services })).body, { detached: "news.example.com" });
});

test("the app's own requests (lib/dns-broker.js) are signed the way the helper checks", async () => {
	const services = fakeServices();
	const realFetch = globalThis.fetch;
	const previous = { url: process.env.DNS_BROKER_URL, secret: process.env.DNS_BROKER_SECRET };
	process.env.DNS_BROKER_URL = "https://dns.example.com/";
	process.env.DNS_BROKER_SECRET = SECRET;
	globalThis.fetch = async (url, init) => {
		if (url !== "https://dns.example.com/") return realFetch(url, init);
		const { status, body } = await handle({ method: init.method, headers: init.headers, body: init.body, env: ENV, fetchImpl: services.fetchImpl });
		return new Response(JSON.stringify(body), { status });
	};
	try {
		const { publishSharedRecords, removeSharedRecords } = await import("../lib/dns-broker.js");
		const { ids } = await publishSharedRecords("cinema", SLUG_RECORDS.map((record) => ({ ...record, purpose: "dkim" })));
		assert.equal(ids.length, 4);
		assert.deepEqual((await removeSharedRecords("cinema", ids)).deleted, ids);
	} finally {
		globalThis.fetch = realFetch;
		process.env.DNS_BROKER_URL = previous.url ?? "";
		process.env.DNS_BROKER_SECRET = previous.secret ?? "";
		if (previous.url === undefined) delete process.env.DNS_BROKER_URL;
		if (previous.secret === undefined) delete process.env.DNS_BROKER_SECRET;
	}
});
