"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import VideoLoop from "@/components/marketing/VideoLoop";
import { cn } from "@/lib/utils";

const WRITE_VIDEO = {
	src: "/marketing/write-with-blocks.mp4",
	poster: "/marketing/write-with-blocks.jpg",
	label: "A restaurant builds a newsletter from blocks, drags its button up, then checks it on a phone",
};

// Every step but the first shows step 3's video until it has its own, and its gradient if it has none.
const STEPS = [
	{
		title: "Make it yours",
		text: "Pick your colours, fonts and logo once. Every email and every page matches.",
		tags: ["Colours", "Fonts", "Logo"],
		video: {
			src: "/marketing/make-it-yours.mp4",
			poster: "/marketing/make-it-yours.jpg",
			label: "A restaurant picks a theme for its newsletter, then changes its colour and heading font",
		},
	},
	{
		title: "Bring your contacts",
		text: "Import from Mailchimp or a spreadsheet. Ostro Email checks every address on the way in.",
		tags: ["Mailchimp import", "CSV", "Tags"],
		gradient: "linear-gradient(135deg, #F3B9A6, #E8754A 55%, #12293D)",
		video: WRITE_VIDEO,
	},
	{
		title: "Write with blocks",
		text: "Drag in text, pictures, buttons, columns and social links, and see it on desktop and phone as you go.",
		tags: ["Drag and drop", "Columns", "Phone preview"],
		gradient: "linear-gradient(135deg, #C9D4DF, #5B7590 55%, #12293D)",
		video: WRITE_VIDEO,
	},
	{
		title: "Publish every issue",
		text: "Each newsletter gets its own website, on Ostro Email or your domain, ready to share and found on Google.",
		tags: ["Newsletter website", "Your domain", "SEO"],
		gradient: "linear-gradient(135deg, #2E4A63, #C9D4DF 55%, #F3B9A6)",
		video: WRITE_VIDEO,
	},
	{
		title: "Send to the inbox",
		text: "New senders warm up gradually, and a send pauses itself if bounces or complaints climb.",
		tags: ["Warm-up", "Auto-pause", "Your sending domain"],
		gradient: "linear-gradient(135deg, #C4471F, #7A2E1A 55%, #0B1A28)",
		video: WRITE_VIDEO,
	},
	{
		title: "Grow on autopilot",
		text: "Signup forms for your site, and welcome emails that go out on their own.",
		tags: ["Signup forms", "Automations", "Double opt-in"],
		gradient: "linear-gradient(135deg, #0B1A28, #2E4A63 55%, #E8754A)",
		video: WRITE_VIDEO,
	},
	{
		title: "Hand it to your AI",
		text: "Connect ChatGPT, Claude or your own tools, and let them draft, schedule and report for you.",
		tags: ["MCP", "API", "ChatGPT and Claude"],
		gradient: "linear-gradient(135deg, #F3B9A6, #C9D4DF 55%, #2E4A63)",
		video: WRITE_VIDEO,
	},
	{
		title: "Keep your list healthy",
		text: "Readers who stop opening get one last-chance email, then rest, so you stop paying for people who never read.",
		tags: ["List cleaning", "Reports", "Fewer bounces"],
		gradient: "linear-gradient(135deg, #5B7590, #12293D 55%, #C4471F)",
		video: WRITE_VIDEO,
	},
];

const SCROLL_STILL_MS = 150;

// How Ostro works, step by step: on large screens a list that stays in place on the left follows the cards scrolling by
// on the right, and picking a step brings its card into view.
export default function SectionSteps() {
	const [active, setActive] = useState(0);
	const cards = useRef([]);
	// The step a click is scrolling to: the ones passed on the way there don't open.
	const target = useRef(null);

	useEffect(() => {
		const observer = new IntersectionObserver(
			(entries) => {
				if (target.current !== null) return;
				for (const entry of entries) if (entry.isIntersecting) setActive(Number(entry.target.dataset.step));
			},
			{ rootMargin: "-45% 0px -45% 0px" }
		);
		for (const card of cards.current) if (card) observer.observe(card);

		// Not every browser has scrollend, so the scroll has arrived once it's been still for a moment. A visitor who
		// scrolled away meanwhile gets the step they stopped at.
		let timer;
		function onScroll() {
			if (target.current === null) return;
			clearTimeout(timer);
			timer = setTimeout(() => {
				target.current = null;
				const middle = window.innerHeight / 2;
				const step = cards.current.findIndex((card) => {
					const { top, bottom } = card.getBoundingClientRect();
					return top <= middle && bottom >= middle;
				});
				if (step >= 0) setActive(step);
			}, SCROLL_STILL_MS);
		}
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => {
			observer.disconnect();
			clearTimeout(timer);
			window.removeEventListener("scroll", onScroll);
		};
	}, []);

	function show(step) {
		const card = cards.current[step];
		if (!card) return;
		setActive(step);
		const { top, height } = card.getBoundingClientRect();
		// Already in place, so no scroll will come to clear the target.
		if (Math.abs(top + height / 2 - window.innerHeight / 2) < 2) return;
		target.current = step;
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
	}

	return (
		<section id="how-it-works" className="scroll-mt-24 py-20 sm:py-24">
			<div className="max-w-2xl">
				<h2 className="text-3xl font-semibold tracking-tight text-balance">How it works</h2>
				<p className="mt-4 text-[17px] leading-8 text-pretty text-muted-foreground">
					From your first contact to your hundredth issue, in eight steps.
				</p>
			</div>

			<div className="mt-12 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
				<ol className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
					{STEPS.map(({ title, text }, step) => {
						const isActive = step === active;
						return (
							<li key={title} className="border-b border-border/70">
								<button
									type="button"
									aria-current={isActive ? "step" : undefined}
									onClick={() => show(step)}
									className="group flex w-full items-start justify-between gap-6 py-5 text-left"
								>
									<span className="min-w-0">
										<span className={cn("block text-lg font-medium tracking-tight transition-colors", isActive ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>
											{title}
										</span>
										<span
											className={cn(
												"grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none",
												isActive ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
											)}
										>
											<span className="overflow-hidden">
												<span className="block pt-2 text-[15px] leading-6 text-pretty text-muted-foreground">{text}</span>
											</span>
										</span>
									</span>
									<span
										className={cn(
											"mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors",
											isActive ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground group-hover:border-foreground/40"
										)}
									>
										<ChevronDown className={cn("size-3.5 transition-transform duration-300 motion-reduce:transition-none", isActive && "rotate-180")} />
									</span>
								</button>
							</li>
						);
					})}
				</ol>

				<div className="flex flex-col gap-6">
					{STEPS.map((item, step) => (
						<article
							key={item.title}
							ref={(card) => {
								cards.current[step] = card;
							}}
							data-step={step}
						>
							{item.video ? <CardVideo {...item} step={step} /> : <CardGradient {...item} step={step} />}
						</article>
					))}
				</div>
			</div>
		</section>
	);
}

// The words go under the video, which fills its card.
function CardVideo({ title, text, tags, video, step }) {
	return (
		<>
			<VideoLoop {...video} className="aspect-[4/3] overflow-hidden rounded-2xl bg-[#0a0a0a] shadow-border" />
			<div className="px-1 pt-4 pb-6">
				<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
					<span className="rounded-full bg-foreground px-2.5 py-1 text-xs font-medium text-background">Step {step + 1}</span>
					<h3 className="mr-auto text-xl font-semibold tracking-tight">{title}</h3>
					<Tags tags={tags} className="border-border text-muted-foreground" />
				</div>
				<p className="mt-2.5 max-w-md text-[15px] leading-6 text-pretty text-muted-foreground lg:hidden">{text}</p>
			</div>
		</>
	);
}

function CardGradient({ title, text, tags, gradient, step }) {
	return (
		<div
			className="relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl p-6 text-white shadow-border sm:p-8"
			style={{ backgroundImage: gradient }}
		>
			<span className="absolute top-5 left-5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-[#0B1A28] sm:top-6 sm:left-6">
				Step {step + 1}
			</span>
			<div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/55 to-transparent" />
			<div className="relative">
				<h3 className="text-2xl font-semibold tracking-tight">{title}</h3>
				<p className="mt-1.5 max-w-md text-[15px] leading-6 text-pretty text-white/85 lg:hidden">{text}</p>
				<div className="mt-4">
					<Tags tags={tags} className="border-white/30 bg-white/10 backdrop-blur-sm" />
				</div>
			</div>
		</div>
	);
}

function Tags({ tags, className }) {
	return (
		<ul className="flex flex-wrap gap-2">
			{tags.map((tag) => (
				<li key={tag} className={cn("rounded-full border px-2.5 py-1 text-xs", className)}>
					{tag}
				</li>
			))}
		</ul>
	);
}
