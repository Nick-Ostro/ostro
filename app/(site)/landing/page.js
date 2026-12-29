import { Bot, Globe, Import, LayoutTemplate, ShieldCheck, Sparkles } from "lucide-react";
import ButtonGetStarted, { SIGNUP_PATH } from "@/components/marketing/ButtonGetStarted";
import CarouselShowcase from "@/components/marketing/CarouselShowcase";
import SectionSteps from "@/components/marketing/SectionSteps";
import { ModeForced } from "@/components/ProviderTheme";
import ScriptJsonLd from "@/components/ScriptJsonLd";
import { APP_NAME } from "@/lib/config";
import { formatNumber } from "@/lib/format";
import { PLANS, YEARLY_MONTHS, getPrice } from "@/lib/plans";

// Ostro's landing page, at / on the marketing site's host (proxy.js). The plans come from lib/plans.js, as billing's do.
export const metadata = {
	title: { absolute: `${APP_NAME} · Email marketing that lands in the inbox` },
	description:
		"Newsletters and email campaigns with a visual editor, a website for every issue and lists that clean themselves. Made in Malta. Get started for free.",
	alternates: { canonical: "/" },
};

const FEATURES = [
	{
		icon: LayoutTemplate,
		title: "A visual editor",
		text: "Drag in text, pictures, buttons, columns, boxes and social links. Your fonts and colours, with desktop and phone previews as you write.",
	},
	{
		icon: Globe,
		title: "A website for every newsletter",
		text: "Each issue is published online too, on Ostro Email or your own domain, so it can be shared, found on Google and read later.",
	},
	{
		icon: Sparkles,
		title: "Lists that clean themselves",
		text: "Readers who stop opening get one last-chance email, then rest. You stop paying for people who never read.",
	},
	{
		icon: ShieldCheck,
		title: "Deliverability built in",
		text: "Ostro Email warms up new senders and pauses a send when bounces or complaints climb, before they hurt your reputation.",
	},
	{
		icon: Import,
		title: "Bring your contacts",
		text: "Import from Mailchimp or a spreadsheet in minutes, add signup forms to your site, or connect Zapier and Make.",
	},
	{
		icon: Bot,
		title: "Works with AI",
		text: "A full API and MCP server, so ChatGPT, Claude and your own tools can draft, schedule and report for you.",
	},
];

const PLAN_DETAILS = {
	starter: { summary: "For growing lists and regular newsletters.", extras: ["Every feature included"] },
	pro: { summary: "For bigger lists and busier sending.", extras: ["Every feature included"] },
};

const SHARED_EXTRAS = ["Newsletter website on your domain", "Send from your own domain", "Automatic list cleaning"];

const QUESTIONS = [
	{
		question: "When can I start?",
		answer: "Right away. Sign up for free and set up your newsletter in a few minutes.",
	},
	{
		question: "Can I move from Mailchimp?",
		answer: "Yes. Export your audience from Mailchimp and import it into Ostro Email in a few minutes. Your contacts and their details come with it.",
	},
	{
		question: "What happens if I go over my plan?",
		answer: "Your dashboard shows how much of your plan you’ve used. Move up to Pro at any time, or yearly if you’d rather save.",
	},
	{
		question: "Who is behind Ostro Email?",
		answer: "Ostro Email is made in Malta by a marketer who has sent newsletters for years and wanted a tool that keeps emails out of spam.",
	},
];

export default function LandingPage() {
	return (
		<>
			{/* Always light, whatever the visitor's device: the help center and the docs keep their choice. */}
			<ModeForced mode="light" />
			<section data-smooth-scroll className="relative isolate overflow-hidden bg-[#0B1A28] px-4 text-white sm:px-6 lg:px-8">
				<div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
					<div className="absolute top-full left-1/2 size-[56rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(196_71_31/0.55),transparent)] blur-2xl" />
					<div className="absolute top-0 left-1/2 h-[28rem] w-[64rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(201_212_223/0.16),transparent)] blur-2xl" />
				</div>
				<div className="mx-auto flex max-w-4xl flex-col items-center pt-24 pb-16 text-center animate-enter sm:pt-32 sm:pb-20">
					<h1 className="text-5xl font-semibold tracking-tight text-balance sm:text-7xl">
						Send newsletters{" "}
						<span className="bg-gradient-to-r from-[#F3B9A6] via-[#E8754A] to-[#C4471F] bg-clip-text text-transparent">people actually read</span>
					</h1>
					<p className="mt-7 max-w-2xl text-lg leading-8 text-pretty text-[#C9D4DF]">
						Ostro Email gives you a drag-and-drop editor, a website for every issue and a list that cleans itself, so your emails keep landing in
						the inbox.
					</p>
					<ButtonGetStarted className="mt-10" />
				</div>
				<div className="-mx-4 sm:-mx-6 lg:-mx-8">
					<CarouselShowcase />
				</div>
			</section>

			<div className="mx-auto max-w-(--site-width) px-4 sm:px-6 lg:px-8">

			<SectionSteps />

			<section id="features" className="scroll-mt-24 border-t border-border/60 py-20 sm:py-24">
				<div className="max-w-2xl">
					<h2 className="text-3xl font-semibold tracking-tight text-balance">Everything you need to send, nothing you don’t</h2>
					<p className="mt-4 text-[17px] leading-8 text-pretty text-muted-foreground">
						Write it, send it, and let Ostro Email look after the parts that usually go wrong.
					</p>
				</div>
				<div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{FEATURES.map(({ icon: Icon, title, text }) => (
						<div key={title} className="flex flex-col gap-3 rounded-xl bg-card p-6 shadow-border">
							<span className="flex size-9 items-center justify-center rounded-lg bg-[#12293D] text-[#C9D4DF]">
								<Icon className="size-4.5" />
							</span>
							<h3 className="font-semibold tracking-tight">{title}</h3>
							<p className="text-[15px] leading-7 text-pretty text-muted-foreground">{text}</p>
						</div>
					))}
				</div>
			</section>

			<section id="pricing" className="scroll-mt-24 border-t border-border/60 py-20 sm:py-24">
				<div className="max-w-2xl">
					<h2 className="text-3xl font-semibold tracking-tight text-balance">Simple pricing</h2>
					<p className="mt-4 text-[17px] leading-8 text-pretty text-muted-foreground">
						Two plans with every feature. Pay yearly and get {12 - YEARLY_MONTHS} months free.
					</p>
				</div>
				<div className="mx-auto mt-12 grid max-w-4xl gap-4 md:grid-cols-2">
					{PLANS.map((plan, index) => {
						const details = PLAN_DETAILS[plan.id] ?? { summary: "", extras: [] };
						const isFeatured = index === PLANS.length - 1;
						return (
							<div
								key={plan.id}
								className={
									isFeatured
										? "flex flex-col rounded-2xl bg-[#12293D] p-7 text-white shadow-border"
										: "flex flex-col rounded-2xl bg-card p-7 shadow-border"
								}
							>
								<h3 className="text-lg font-semibold">{plan.name}</h3>
								<p className={isFeatured ? "mt-1 text-sm text-[#C9D4DF]" : "mt-1 text-sm text-muted-foreground"}>{details.summary}</p>
								<p className="mt-6 flex items-baseline gap-1.5">
									<span className="text-4xl font-semibold tracking-tight tabular-nums">€{formatNumber(plan.monthlyPrice)}</span>
									<span className={isFeatured ? "text-sm text-[#C9D4DF]" : "text-sm text-muted-foreground"}>a month</span>
								</p>
								<p className={isFeatured ? "mt-1 text-sm text-[#C9D4DF] tabular-nums" : "mt-1 text-sm text-muted-foreground tabular-nums"}>
									or €{formatNumber(getPrice(plan, "year"))} a year
								</p>
								<ul className="mt-6 flex flex-col gap-2.5 text-[15px]">
									<li className="tabular-nums">{formatNumber(plan.emailsPerMonth)} emails a month</li>
									<li className="tabular-nums">Up to {formatNumber(plan.subscribers)} subscribers</li>
									{[...details.extras, ...SHARED_EXTRAS].map((extra) => (
										<li key={extra}>{extra}</li>
									))}
								</ul>
								<a
									href={SIGNUP_PATH}
									className={
										isFeatured
											? "mt-8 inline-flex h-10 items-center justify-center rounded-lg bg-white px-4 text-sm font-medium text-[#12293D] transition-opacity hover:opacity-90"
											: "mt-8 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
									}
								>
									Get started for free
								</a>
							</div>
						);
					})}
				</div>
			</section>

			<section id="questions" className="scroll-mt-24 border-t border-border/60 py-20 sm:py-24">
				<h2 className="text-3xl font-semibold tracking-tight">Questions</h2>
				<dl className="mt-8 grid max-w-4xl gap-x-12 gap-y-8 md:grid-cols-2">
					{QUESTIONS.map(({ question, answer }) => (
						<div key={question}>
							<dt className="font-medium">{question}</dt>
							<dd className="mt-2 text-[15px] leading-7 text-pretty text-muted-foreground">{answer}</dd>
						</div>
					))}
				</dl>
			</section>

			<section className="mb-20 rounded-3xl bg-[#12293D] px-6 py-16 text-center text-white sm:mb-28 sm:px-12">
				<h2 className="mx-auto max-w-xl text-3xl font-semibold tracking-tight text-balance">Start sending with Ostro Email</h2>
				<p className="mx-auto mt-4 max-w-lg text-[17px] leading-8 text-pretty text-[#C9D4DF]">
					Sign up for free, bring your contacts and send your first newsletter today.
				</p>
				<ButtonGetStarted className="mt-8" />
			</section>

			<ScriptJsonLd
				data={{
					"@context": "https://schema.org",
					"@type": "FAQPage",
					mainEntity: QUESTIONS.map(({ question, answer }) => ({
						"@type": "Question",
						name: question,
						acceptedAnswer: { "@type": "Answer", text: answer },
					})),
				}}
			/>
			</div>
		</>
	);
}
