import { createHmac, timingSafeEqual } from "node:crypto";

// Ostro Email's DNS helper: the app (lib/dns-broker.js) signs each request with DNS_BROKER_SECRET, and only this
// project holds the Cloudflare and Vercel tokens. It writes nothing but a shared address's records under
// <slug>.SHARED_DOMAIN, tagged for that slug, and puts website hosts on the app's Vercel project.
//
// Environment: DNS_BROKER_SECRET, SHARED_DOMAIN, CLOUDFLARE_API_TOKEN (Edit zone DNS on SHARED_DOMAIN only),
// CLOUDFLARE_ZONE_ID (optional: looked up by name), VERCEL_TOKEN, VERCEL_TEAM_ID, VERCEL_PROJECT_ID (the app's),
// DAILY_RECORD_CAP (records created a day, 300 unless set), PROTECTED_HOSTS (never attached or detached).

const MAX_SKEW_SECONDS = 300;
const RECORD_TYPES = new Set(["CNAME", "TXT", "MX"]);
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const HOST = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const MAX_RECORDS = 10;
const DEFAULT_CAP = 300;
const DEFAULT_PROTECTED = ["ostro.email", "www.ostro.email", "app.ostro.email"];

function answer(status, body) {
	return { status, body };
}

function refuse(status, message) {
	return answer(status, { error: message, message });
}

function readEnv(env) {
	const sharedDomain = String(env.SHARED_DOMAIN ?? "").trim().toLowerCase();
	const protectedHosts = String(env.PROTECTED_HOSTS ?? "")
		.split(",")
		.map((host) => host.trim().toLowerCase())
		.filter(Boolean);
	return {
		secret: env.DNS_BROKER_SECRET,
		sharedDomain,
		cloudflareToken: env.CLOUDFLARE_API_TOKEN,
		zoneId: env.CLOUDFLARE_ZONE_ID,
		vercelToken: env.VERCEL_TOKEN,
		teamId: env.VERCEL_TEAM_ID,
		projectId: env.VERCEL_PROJECT_ID,
		cap: Number(env.DAILY_RECORD_CAP) > 0 ? Number(env.DAILY_RECORD_CAP) : DEFAULT_CAP,
		protectedHosts: new Set([...(protectedHosts.length ? protectedHosts : DEFAULT_PROTECTED), sharedDomain, `www.${sharedDomain}`]),
	};
}

// The app's signature: HMAC-SHA256 of "<timestamp>.<body>", and a timestamp at most 5 minutes off, so an old
// request can't be replayed.
function isSigned(config, headers, body, now) {
	const timestamp = String(headers["x-ostro-timestamp"] ?? "");
	const signature = String(headers["x-ostro-signature"] ?? "").replace(/^sha256=/, "");
	if (!config.secret || !/^\d+$/.test(timestamp) || !/^[0-9a-f]{64}$/.test(signature)) return false;
	if (Math.abs(Math.floor(now / 1000) - Number(timestamp)) > MAX_SKEW_SECONDS) return false;
	const expected = createHmac("sha256", config.secret).update(`${timestamp}.${body}`).digest();
	return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

class UpstreamError extends Error {
	constructor(service, status, message) {
		super(`${service} answered ${status}: ${message}`);
		this.status = status;
	}
}

async function cloudflare(config, fetchImpl, path, init = {}) {
	const response = await fetchImpl(`https://api.cloudflare.com/client/v4${path}`, {
		...init,
		headers: { authorization: `Bearer ${config.cloudflareToken}`, "content-type": "application/json" },
	});
	const data = await response.json().catch(() => null);
	if (!response.ok || data?.success === false) {
		throw new UpstreamError("Cloudflare", response.status, data?.errors?.map((error) => error.message).join("; ") || "no details");
	}
	return data;
}

async function vercel(config, fetchImpl, path, init = {}) {
	const separator = path.includes("?") ? "&" : "?";
	const response = await fetchImpl(`https://api.vercel.com${path}${separator}teamId=${encodeURIComponent(config.teamId)}`, {
		...init,
		headers: { authorization: `Bearer ${config.vercelToken}`, "content-type": "application/json" },
	});
	const data = await response.json().catch(() => null);
	return { status: response.status, ok: response.ok, data };
}

async function getZoneId(config, fetchImpl) {
	if (config.zoneId) return config.zoneId;
	const data = await cloudflare(config, fetchImpl, `/zones?name=${encodeURIComponent(config.sharedDomain)}`);
	const zone = data.result?.[0];
	if (!zone) throw new UpstreamError("Cloudflare", 404, `no zone for ${config.sharedDomain}`);
	config.zoneId = zone.id;
	return zone.id;
}

function tagFor(slug) {
	return `ostro:${slug}`;
}

// A record is the slug's own: its name is <slug>.SHARED_DOMAIN or under it, of a type the email provider asks for.
function readRecord(config, slug, record) {
	const type = String(record?.type ?? "").toUpperCase();
	const name = String(record?.name ?? "").trim().toLowerCase().replace(/\.$/, "");
	const value = String(record?.value ?? "").trim();
	const own = `${slug}.${config.sharedDomain}`;
	if (!RECORD_TYPES.has(type) || !value || value.length > 2048) return null;
	if (name !== own && !name.endsWith(`.${own}`)) return null;
	if (type === "MX") {
		const match = value.match(/^(\d{1,5})\s+([a-z0-9.-]+)$/i);
		if (!match) return null;
		return { type, name, content: match[2].replace(/\.$/, ""), priority: Number(match[1]) };
	}
	return { type, name, content: type === "CNAME" ? value.replace(/\.$/, "") : value };
}

// Records made in the last day, from their tags: past the cap, every new shared address waits (429).
async function countToday(config, fetchImpl, zoneId, now) {
	const since = new Date(now - 24 * 60 * 60 * 1000).toISOString();
	const data = await cloudflare(config, fetchImpl, `/zones/${zoneId}/dns_records?comment.startswith=ostro:&per_page=1000`);
	return (data.result ?? []).filter((record) => record.created_on && record.created_on > since).length;
}

async function attachHost(config, fetchImpl, host) {
	const { status, ok, data } = await vercel(config, fetchImpl, `/v10/projects/${encodeURIComponent(config.projectId)}/domains`, {
		method: "POST",
		body: JSON.stringify({ name: host }),
	});
	if (ok) return { verified: Boolean(data?.verified), verification: data?.verification ?? [] };
	const code = data?.error?.code;
	if (status === 409 && code === "domain_already_in_use") return refuse(409, `${host} is on another Vercel project`);
	if (status === 400 && code === "domain_already_exists") {
		const current = await vercel(config, fetchImpl, `/v9/projects/${encodeURIComponent(config.projectId)}/domains/${encodeURIComponent(host)}`);
		if (current.ok) return { verified: Boolean(current.data?.verified), verification: current.data?.verification ?? [] };
	}
	throw new UpstreamError("Vercel", status, data?.error?.message ?? "no details");
}

async function detachHost(config, fetchImpl, host) {
	const { status, ok, data } = await vercel(config, fetchImpl, `/v9/projects/${encodeURIComponent(config.projectId)}/domains/${encodeURIComponent(host)}`, {
		method: "DELETE",
	});
	if (ok || status === 404) return { detached: host };
	throw new UpstreamError("Vercel", status, data?.error?.message ?? "no details");
}

async function createRecords(config, fetchImpl, { slug, records }, now) {
	if (!SLUG.test(String(slug ?? ""))) return refuse(400, "A slug is lowercase letters, numbers and dashes");
	if (!Array.isArray(records) || records.length === 0 || records.length > MAX_RECORDS) return refuse(400, `Send 1 to ${MAX_RECORDS} records`);
	const parsed = records.map((record) => readRecord(config, slug, record));
	if (parsed.some((record) => !record)) return refuse(400, `Only CNAME, TXT and MX records under ${slug}.${config.sharedDomain}`);
	const zoneId = await getZoneId(config, fetchImpl);
	if ((await countToday(config, fetchImpl, zoneId, now)) + parsed.length > config.cap) return refuse(429, "The daily cap on new records is reached");

	// All or none: a record that fails takes back the ones made before it.
	const ids = [];
	try {
		for (const record of parsed) {
			const data = await cloudflare(config, fetchImpl, `/zones/${zoneId}/dns_records`, {
				method: "POST",
				body: JSON.stringify({ ...record, ttl: 1, proxied: false, comment: tagFor(slug) }),
			});
			ids.push(data.result.id);
		}
	} catch (error) {
		await Promise.allSettled(ids.map((id) => cloudflare(config, fetchImpl, `/zones/${zoneId}/dns_records/${id}`, { method: "DELETE" })));
		throw error;
	}
	// The newsletter's website, at <slug>.SHARED_DOMAIN, needs a certificate from the app's project.
	const host = `${slug}.${config.sharedDomain}`;
	if (parsed.some((record) => record.type === "CNAME" && record.name === host)) await attachHost(config, fetchImpl, host);
	return answer(200, { ids });
}

async function deleteRecords(config, fetchImpl, { slug, ids }) {
	if (!SLUG.test(String(slug ?? ""))) return refuse(400, "A slug is lowercase letters, numbers and dashes");
	if (!Array.isArray(ids) || ids.length > MAX_RECORDS || ids.some((id) => !/^[0-9a-f]{32}$/.test(String(id)))) return refuse(400, "Send the record ids");
	const zoneId = await getZoneId(config, fetchImpl);
	const deleted = [];
	for (const id of ids) {
		let record;
		try {
			record = (await cloudflare(config, fetchImpl, `/zones/${zoneId}/dns_records/${id}`)).result;
		} catch (error) {
			if (error.status === 404) continue;
			throw error;
		}
		// Only the slug's own: an id from another slug, or a record the helper didn't make, stays.
		if (record?.comment !== tagFor(slug)) continue;
		await cloudflare(config, fetchImpl, `/zones/${zoneId}/dns_records/${id}`, { method: "DELETE" });
		deleted.push(id);
	}
	await detachHost(config, fetchImpl, `${slug}.${config.sharedDomain}`);
	return answer(200, { deleted });
}

function readHost(config, host) {
	const name = String(host ?? "").trim().toLowerCase().replace(/\.$/, "");
	if (!HOST.test(name) || config.protectedHosts.has(name)) return null;
	// The shared domain's own subdomains come and go with their records, never on their own.
	if (name.endsWith(`.${config.sharedDomain}`)) return null;
	return name;
}

// The app's request, answered: 401 unsigned, 400 malformed, 409 a host on another project, 429 the daily cap,
// 502 Cloudflare or Vercel failing.
export async function handle({ method, headers = {}, body = "", env = process.env, fetchImpl = fetch, now = Date.now() }) {
	const config = readEnv(env);
	if (method !== "POST") return refuse(405, "POST only");
	if (!config.sharedDomain || !config.cloudflareToken || !config.vercelToken || !config.teamId || !config.projectId) {
		return refuse(503, "The helper isn't set up");
	}
	if (!isSigned(config, headers, body, now)) return refuse(401, "Not signed");
	let payload;
	try {
		payload = JSON.parse(body);
	} catch {
		return refuse(400, "Not JSON");
	}
	try {
		if (payload?.action === "create") return await createRecords(config, fetchImpl, payload, now);
		if (payload?.action === "delete") return await deleteRecords(config, fetchImpl, payload);
		if (payload?.action === "attach" || payload?.action === "detach") {
			const host = readHost(config, payload.host);
			if (!host) return refuse(400, "That host can't be changed here");
			const result = payload.action === "attach" ? await attachHost(config, fetchImpl, host) : await detachHost(config, fetchImpl, host);
			return result.status ? result : answer(200, result);
		}
		return refuse(400, "Unknown action");
	} catch (error) {
		console.error(`[dns-broker] ${payload?.action}: ${error.message}`);
		return refuse(502, error.message);
	}
}
