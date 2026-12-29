"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const SLIDES = [
	{ caption: "Your newsletter, designed in minutes. Drag in pictures, buttons and columns.", from: "#12293D", via: "#2E4A63", to: "#C4471F" },
	{ caption: "Every issue gets its own web page, ready to share and found on Google.", from: "#F3B9A6", via: "#E8754A", to: "#12293D" },
	{ caption: "Readers who stopped opening got a last-chance email. Your list is cleaner.", from: "#C9D4DF", via: "#5B7590", to: "#12293D" },
	{ caption: "Bounces climbed, so Ostro Email paused the send before it hurt your reputation.", from: "#C4471F", via: "#7A2E1A", to: "#0B1A28" },
	{ caption: "3,214 contacts brought in from Mailchimp in under a minute.", from: "#2E4A63", via: "#C9D4DF", to: "#F3B9A6" },
];

const TYPE_MS = 32;
const HOLD_MS = 3500;

function prefersReducedMotion() {
	return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// The caption over the card in the middle, typed out a letter at a time; once it's all there and has been read, the
// next card comes, unless the visitor is pointing at the carousel. Remounted for each card, so it starts empty. The
// letters still to come are there but unseen, so each line is where it ends up from the first letter.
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
		<p className="text-xl leading-snug font-semibold sm:text-2xl">
			<span className="sr-only">{text}</span>
			<span aria-hidden="true">
				{text.slice(0, Math.max(0, length - 1))}
				{/* The last letter and the caret don't part at a line's end. */}
				<span className="whitespace-nowrap">
					{text.slice(Math.max(0, length - 1), length)}
					<span className="relative inline-block w-0">
						<span className="absolute -bottom-[0.2em] left-0.5 h-[1.1em] w-0.5 bg-white animate-caret" />
					</span>
				</span>
				<span className="invisible">{text.slice(length)}</span>
			</span>
		</p>
	);
}

const COUNT = SLIDES.length;
// Three copies in a row, so there's always a card on either side: moving past the middle copy's ends lands on a copy,
// then the row jumps back to the same card in the middle copy without moving on screen.
const ROW = [0, 1, 2].flatMap((copy) => SLIDES.map((slide, index) => ({ ...slide, key: `${copy}-${index}`, index })));

// The landing page's cards under the hero: the one in the middle bright, its neighbours dimmed, with arrows at the top
// right and dots under them, round and round.
export default function CarouselShowcase() {
	const [position, setPosition] = useState(COUNT);
	const [isJumping, setIsJumping] = useState(false);
	const [isPaused, setIsPaused] = useState(false);
	const index = position % COUNT;
	// Without motion there's no slide to wait for, so it lands in the middle copy straight away; with motion, never past
	// the copies, however fast the arrows are pressed.
	const go = (step) =>
		setPosition((current) =>
			prefersReducedMotion() ? COUNT + ((((current + step) % COUNT) + COUNT) % COUNT) : Math.min(3 * COUNT - 1, Math.max(0, current + step))
		);
	const goTo = (slide) => setPosition(COUNT + slide);

	function settle(event) {
		if (event.target !== event.currentTarget || event.propertyName !== "transform" || (position >= COUNT && position < 2 * COUNT)) return;
		setIsJumping(true);
		setPosition(COUNT + index);
	}

	useEffect(() => {
		if (!isJumping) return;
		const frame = requestAnimationFrame(() => requestAnimationFrame(() => setIsJumping(false)));
		return () => cancelAnimationFrame(frame);
	}, [isJumping]);

	return (
		<section
			aria-roledescription="carousel"
			aria-label="What Ostro Email does"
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
					onTransitionEnd={settle}
					className={cn(
						"relative left-1/2 flex gap-(--gap) transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
						isJumping && "transition-none [&>li]:transition-none"
					)}
					style={{ transform: `translateX(calc(${-position} * (var(--card) + var(--gap)) - var(--card) / 2))` }}
				>
					{ROW.map(({ key, from, via, to }, place) => (
						<li
							key={key}
							aria-hidden={place !== position}
							className={cn(
								"aspect-[4/3] w-(--card) shrink-0 rounded-3xl shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] transition-[filter,opacity,scale] duration-500 motion-reduce:transition-none",
								place === position ? "scale-100 opacity-100 brightness-110" : "scale-[0.96] opacity-60 brightness-50"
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
						onClick={() => goTo(slide)}
						className={cn("h-2 rounded-full transition-all duration-300", slide === index ? "w-6 bg-white" : "w-2 bg-white/40 hover:bg-white/60")}
					/>
				))}
			</div>
		</section>
	);
}
