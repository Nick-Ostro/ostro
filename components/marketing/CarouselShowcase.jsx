"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const SLIDES = [
	{ caption: "Your newsletter, designed in minutes. Drag in pictures, buttons and columns.", from: "#12293D", via: "#2E4A63", to: "#C4471F" },
	{ caption: "Every issue gets its own web page, ready to share and found on Google.", from: "#F3B9A6", via: "#E8754A", to: "#12293D" },
	{ caption: "Readers who stopped opening got a last-chance email. Your list is cleaner.", from: "#C9D4DF", via: "#5B7590", to: "#12293D" },
	{ caption: "Bounces climbed, so Ostro paused the send before it hurt your reputation.", from: "#C4471F", via: "#7A2E1A", to: "#0B1A28" },
	{ caption: "3,214 contacts brought in from Mailchimp in under a minute.", from: "#2E4A63", via: "#C9D4DF", to: "#F3B9A6" },
];

const TYPE_MS = 32;
const HOLD_MS = 3500;

function prefersReducedMotion() {
	return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// The caption over the card in the middle, typed out a letter at a time; once it's all there and has been read, the
// next card comes, unless the visitor is pointing at the carousel. Remounted for each card, so it starts empty.
function Caption({ text, isPaused, onRead }) {
	const [length, setLength] = useState(0);
	const isTyped = length >= text.length;

	useEffect(() => {
		if (isTyped) return;
		const timer = setInterval(() => setLength((current) => (prefersReducedMotion() ? text.length : Math.min(current + 1, text.length))), TYPE_MS);
		return () => clearInterval(timer);
	}, [isTyped, text.length]);

	useEffect(() => {
		if (!isTyped || isPaused || prefersReducedMotion()) return;
		const timer = setTimeout(onRead, HOLD_MS);
		return () => clearTimeout(timer);
	}, [isTyped, isPaused, onRead]);

	return (
		<p className="text-xl leading-snug font-semibold text-balance sm:text-2xl">
			<span className="sr-only">{text}</span>
			<span aria-hidden="true">
				{text.slice(0, length)}
				<span className="ml-0.5 inline-block h-[1.1em] w-0.5 translate-y-[0.15em] bg-white animate-caret" />
			</span>
		</p>
	);
}

// The landing page's cards under the hero: the one in the middle bright, its neighbours dimmed, with arrows at the top
// right and dots under them.
export default function CarouselShowcase() {
	const [index, setIndex] = useState(1);
	const [isPaused, setIsPaused] = useState(false);
	const go = (step) => setIndex((current) => (current + step + SLIDES.length) % SLIDES.length);

	return (
		<section
			aria-roledescription="carousel"
			aria-label="What Ostro does"
			className="relative pb-20 [--card:min(80vw,34rem)] [--gap:1.75rem] sm:pb-28"
			onMouseEnter={() => setIsPaused(true)}
			onMouseLeave={() => setIsPaused(false)}
		>
			<div className="mx-auto mb-6 flex max-w-(--site-width) justify-end gap-2 px-4 sm:px-6 lg:px-8">
				{[
					{ step: -1, label: "Previous", Icon: ChevronLeft },
					{ step: 1, label: "Next", Icon: ChevronRight },
				].map(({ step, label, Icon }) => (
					<button
						key={label}
						type="button"
						aria-label={label}
						onClick={() => go(step)}
						className="flex size-10 items-center justify-center rounded-lg border border-white/25 text-white transition-colors duration-150 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
					>
						<Icon className="size-4" />
					</button>
				))}
			</div>

			<div className="relative overflow-hidden">
				<ul
					className="relative left-1/2 flex gap-(--gap) transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none"
					style={{ transform: `translateX(calc(${-index} * (var(--card) + var(--gap)) - var(--card) / 2))` }}
				>
					{SLIDES.map(({ caption, from, via, to }, slide) => (
						<li
							key={caption}
							aria-hidden={slide !== index}
							className={cn(
								"aspect-[4/3] w-(--card) shrink-0 rounded-3xl shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] transition-[filter,opacity,scale] duration-500 motion-reduce:transition-none",
								slide === index ? "scale-100 opacity-100 brightness-110" : "scale-[0.96] opacity-60 brightness-50"
							)}
							style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${via} 55%, ${to})` }}
						/>
					))}
				</ul>
				<div aria-live="polite" className="pointer-events-none absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-center">
					<div className="min-h-[6.5rem] w-full max-w-3xl rounded-2xl border border-white/30 bg-[#0B1A28]/90 px-6 py-5 text-center text-white shadow-[0_20px_60px_-20px_rgb(0_0_0/0.7)] backdrop-blur-sm sm:px-10 sm:py-6">
						<Caption key={index} text={SLIDES[index].caption} isPaused={isPaused} onRead={() => go(1)} />
					</div>
				</div>
			</div>

			<div className="mt-8 flex justify-center gap-2">
				{SLIDES.map(({ caption }, slide) => (
					<button
						key={caption}
						type="button"
						aria-label={`Card ${slide + 1}`}
						aria-current={slide === index}
						onClick={() => setIndex(slide)}
						className={cn("h-2 rounded-full transition-all duration-300", slide === index ? "w-6 bg-white" : "w-2 bg-white/40 hover:bg-white/60")}
					/>
				))}
			</div>
		</section>
	);
}
