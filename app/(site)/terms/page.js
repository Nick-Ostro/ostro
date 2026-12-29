import Link from "next/link";
import ArticleLegal, { LEGAL_CONTACT } from "@/components/marketing/ArticleLegal";
import { DELETION_GRACE_DAYS } from "@/lib/account-deletion";
import { YEARLY_MONTHS } from "@/lib/plans";

export const metadata = {
	title: "Terms of service",
	description: "The terms for using Ostro Email, including what you can and can't send.",
	alternates: { canonical: "/terms" },
};

export default function TermsPage() {
	return (
		<ArticleLegal title="Terms of service" summary="The agreement between you and Ostro Email when you use it. Plain words, as far as we can.">
			<h2 id="who">Who we are</h2>
			<p>
				Ostro Email is an email marketing service run from Malta. In these terms, &ldquo;Ostro Email&rdquo;, &ldquo;we&rdquo; and &ldquo;us&rdquo;
				mean the operator of Ostro Email, and &ldquo;you&rdquo; means the person or business using it. You can reach us at{" "}
				<a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>.
			</p>
			<p>By creating an account or using Ostro Email, you agree to these terms and to our <Link href="/privacy">privacy policy</Link>.</p>

			<h2 id="service">The service</h2>
			<p>
				Ostro Email lets you write, send and publish newsletters and email campaigns, manage your contacts, and connect other tools
				through its API. It&rsquo;s meant for businesses and professionals: you need to be at least 18 and able to agree to these
				terms on behalf of whoever you send for.
			</p>
			<p>
				You&rsquo;re responsible for your account, for keeping access to your email address safe, and for what anyone you invite to
				your team does in it.
			</p>

			<h2 id="sending">What you can send</h2>
			<p>Ostro Email only works if inboxes trust the emails it sends. So when you send with Ostro Email, you agree to:</p>
			<ul>
				<li>
					<strong>Only email people who asked to hear from you.</strong> They signed up, bought from you recently and were told they
					would get emails, or otherwise gave consent that meets the law where they live.
				</li>
				<li>
					<strong>Never use bought, rented, shared or scraped lists</strong>, or addresses collected for another purpose.
				</li>
				<li>
					<strong>Keep the unsubscribe link</strong> Ostro Email adds, and never bring back someone who unsubscribed, bounced or marked
					you as spam without their fresh consent.
				</li>
				<li>
					<strong>Say who you are</strong>: send from a name and address your readers recognise, and include your postal address,
					as Ostro Email asks you to.
				</li>
				<li>
					<strong>Send nothing illegal, deceptive or harmful</strong>: no phishing, malware, scams, impersonation, hateful or
					sexually explicit content, or content that breaks someone else&rsquo;s rights.
				</li>
				<li>
					<strong>Follow the law that applies to you</strong>, including the GDPR and the ePrivacy rules in the EU, and anti-spam
					laws elsewhere.
				</li>
			</ul>
			<p>
				Ostro Email checks new senders and their content, watches bounces and spam complaints, and may pause a send, ask you questions,
				or block an account that breaks these rules or puts other senders at risk. We&rsquo;ll tell you why when we do.
			</p>

			<h2 id="plans">Plans and payment</h2>
			<p>
				Paid plans are billed in advance, monthly or yearly (a year costs {YEARLY_MONTHS} months), through Stripe, and renew
				automatically until you cancel. Prices are shown on <Link href="/#pricing">our pricing</Link> and at checkout, including
				any tax that applies.
			</p>
			<p>
				You can cancel at any time from the billing page: your plan then runs until the end of the period you paid for. Partial
				months and years aren&rsquo;t refunded. If we can&rsquo;t take a new account&rsquo;s newsletter on board, we refund its first
				payment in full. If we change a price, we&rsquo;ll tell you at least 30 days before it applies to you.
			</p>

			<h2 id="content">Your content</h2>
			<p>
				Your newsletters, contacts and everything else you put in Ostro Email stay yours. You give us permission to store, process and
				send them only as needed to run Ostro Email for you, including publishing the issues you choose to put on your newsletter
				website. For your contacts&rsquo; personal data, you&rsquo;re the controller and we process it on your behalf, as the{" "}
				<Link href="/privacy#processor">privacy policy</Link> describes.
			</p>
			<p>You can export your contacts at any time.</p>

			<h2 id="open-source">Open source</h2>
			<p>
				Ostro Email&rsquo;s code is open source under the GNU Affero General Public License, version 3, and{" "}
				<a href="https://github.com/Nick-Ostro/ostro">available on GitHub</a>. That licence covers the code. These terms cover the
				service we run.
			</p>

			<h2 id="availability">Availability and liability</h2>
			<p>
				We work hard to keep Ostro Email running and your emails delivered, but we can&rsquo;t promise it will always be available or that
				every email reaches every inbox: that depends on mailbox providers too. Ostro Email is provided &ldquo;as is&rdquo;.
			</p>
			<p>
				As far as the law allows, we&rsquo;re not liable for indirect losses, like lost profits or lost data, and our total
				liability to you is limited to what you paid us in the 12 months before the claim. Nothing in these terms limits liability
				that can&rsquo;t be limited by law.
			</p>

			<h2 id="ending">Ending</h2>
			<p>
				You can delete your account at any time from your account page. It&rsquo;s deleted for good after {DELETION_GRACE_DAYS}{" "}
				days, and until then you can restore it. We may suspend or close an account that breaks these terms, fails to pay, or
				puts Ostro Email or other senders at risk.
			</p>

			<h2 id="changes">Changes and law</h2>
			<p>
				We may update these terms as Ostro Email changes. If a change matters, we&rsquo;ll tell you by email before it applies. These terms
				are governed by the laws of Malta, and the courts of Malta handle any dispute, without taking away the rights consumer law
				gives you where you live.
			</p>
		</ArticleLegal>
	);
}
