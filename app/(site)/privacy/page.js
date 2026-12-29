import Link from "next/link";
import ArticleLegal, { LEGAL_CONTACT } from "@/components/marketing/ArticleLegal";
import { DELETION_GRACE_DAYS } from "@/lib/account-deletion";

export const metadata = {
	title: "Privacy policy",
	description: "What Ostro Email collects, why, who helps us run it, and your rights.",
	alternates: { canonical: "/privacy" },
};

const PROVIDERS = [
	{ name: "Vercel", does: "Hosts the app and website, stores uploaded pictures, and checks for bots", where: "Sweden (EU), served worldwide" },
	{ name: "MongoDB Atlas", does: "Stores your account, newsletters and contacts", where: "Sweden (EU)" },
	{ name: "Amazon Web Services (SES)", does: "Sends your newsletters and campaigns", where: "Sweden (EU)" },
	{ name: "Resend", does: "Sends Ostro Email's own emails, like sign-in codes and receipts", where: "United States" },
	{ name: "Stripe", does: "Takes payments and keeps card details", where: "Ireland (EU) and United States" },
	{ name: "OpenAI", does: "Checks newsletter content and names for abuse", where: "United States" },
	{ name: "Upstash", does: "Schedules sending jobs", where: "EU and United States" },
];

export default function PrivacyPage() {
	return (
		<ArticleLegal title="Privacy policy" summary="What Ostro Email collects, why, who helps us run it, and the rights you have over it.">
			<h2 id="who">Who we are</h2>
			<p>
				Ostro Email is an email marketing service run from Malta. For the personal data of people who use Ostro Email, visit our website or
				join the waitlist, we&rsquo;re the controller. Questions, or requests about your data, go to{" "}
				<a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>.
			</p>

			<h2 id="collect">What we collect and why</h2>
			<ul>
				<li>
					<strong>Your account</strong>: your email address, name and picture if you add them, your newsletters, sender addresses
					and domains, and your team members&rsquo; addresses. We need these to run your account.
				</li>
				<li>
					<strong>Billing</strong>: your plan, invoices and the name and country on them. Stripe keeps your card details: we never
					see them. We need these to bill you and to meet tax law.
				</li>
				<li>
					<strong>Security</strong>: IP addresses and basic request details, to limit abuse, stop bots and keep accounts safe. This
					is in our legitimate interest, and yours.
				</li>
				<li>
					<strong>The waitlist</strong>: your email address, only to tell you when there&rsquo;s a place for you. Ask us and we&rsquo;ll
					remove it.
				</li>
				<li>
					<strong>Messages</strong>: what you write to us, to answer you.
				</li>
			</ul>
			<p>We don&rsquo;t sell personal data, show ads, or use advertising or analytics trackers.</p>

			<h2 id="processor">Your subscribers&rsquo; data</h2>
			<p>
				When you send with Ostro Email, the contacts you add or collect belong to you: you&rsquo;re their controller, and we process
				their data only on your behalf and on your instructions, to run Ostro Email for you. That includes their email address, the
				fields and tags you add, how and when they subscribed, whether they opened or clicked your emails (through a small image
				and links that pass through Ostro Email), unsubscribes, bounces and spam complaints.
			</p>
			<p>
				Ostro Email keeps a shared list of addresses that bounced, complained or asked never to be emailed, stored as one-way hashes, so
				no sender on Ostro Email emails them again. If you&rsquo;re a subscriber and want your data changed or deleted, the newsletter that
				emailed you can do it. Write to us if you can&rsquo;t reach them, and we&rsquo;ll pass it on.
			</p>

			<h2 id="cookies">Cookies</h2>
			<p>
				Ostro Email only uses the cookies it needs: one to keep you signed in, and one to remember which newsletter you have open. None
				are used to track you across sites.
			</p>

			<h2 id="providers">Who helps us run Ostro Email</h2>
			<p>These companies process data for us, under contracts that limit them to doing so:</p>
			<table>
				<thead>
					<tr>
						<th>Company</th>
						<th>What for</th>
						<th>Where</th>
					</tr>
				</thead>
				<tbody>
					{PROVIDERS.map(({ name, does, where }) => (
						<tr key={name}>
							<td>{name}</td>
							<td>{does}</td>
							<td>{where}</td>
						</tr>
					))}
				</tbody>
			</table>
			<p>
				Where data leaves the EU, it&rsquo;s protected by the EU-US Data Privacy Framework or the European Commission&rsquo;s
				standard contractual clauses.
			</p>

			<h2 id="keep">How long we keep it</h2>
			<p>
				Your account&rsquo;s data stays while you have it. When you delete your account, it&rsquo;s deleted for good after{" "}
				{DELETION_GRACE_DAYS} days, unless you restore it first. Invoices are kept as long as tax law requires. Hashed addresses
				on the never-email list are kept so their wishes keep being respected.
			</p>

			<h2 id="rights">Your rights</h2>
			<p>
				You can ask to see, correct, export or delete your data, to restrict or object to how we use it, and to withdraw consent
				you gave. Most of it you can change or export yourself in Ostro. For the rest, write to{" "}
				<a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a> and we&rsquo;ll answer within a month.
			</p>
			<p>
				If you think we got it wrong, you can complain to Malta&rsquo;s Information and Data Protection Commissioner, or the data
				protection authority where you live.
			</p>

			<h2 id="changes">Changes</h2>
			<p>
				We&rsquo;ll update this policy when what we do changes, and email account holders when a change matters. See also our{" "}
				<Link href="/terms">terms of service</Link>.
			</p>
		</ArticleLegal>
	);
}
