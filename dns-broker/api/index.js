import { handle } from "../broker.js";

// Vercel's entry: the app signs each request (lib/dns-broker.js); broker.js does the rest.
export default async function handler(request, response) {
	const chunks = [];
	for await (const chunk of request) chunks.push(chunk);
	const { status, body } = await handle({ method: request.method, headers: request.headers, body: Buffer.concat(chunks).toString("utf8") });
	response.status(status).setHeader("content-type", "application/json").send(JSON.stringify(body));
}
