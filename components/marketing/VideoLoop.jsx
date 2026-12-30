"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// A silent loop that plays only while it's on screen, so nothing downloads before then. Visitors who ask for less motion
// get its picture, and the button to play it.
export default function VideoLoop({ src, poster, label, className }) {
	const video = useRef(null);
	const isHeld = useRef(false);
	const [isPlaying, setIsPlaying] = useState(false);

	useEffect(() => {
		const element = video.current;
		isHeld.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) element.pause();
				else if (!isHeld.current) element.play().catch(() => {});
			},
			{ threshold: 0.35 }
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	function toggle() {
		isHeld.current = isPlaying;
		if (isPlaying) video.current.pause();
		else video.current.play().catch(() => {});
	}

	const Icon = isPlaying ? Pause : Play;
	return (
		<div className={cn("relative", className)}>
			<video
				ref={video}
				src={src}
				poster={poster}
				aria-label={label}
				muted
				loop
				playsInline
				preload="none"
				onPlay={() => setIsPlaying(true)}
				onPause={() => setIsPlaying(false)}
				className="block size-full object-cover"
			/>
			<button
				type="button"
				onClick={toggle}
				aria-label={isPlaying ? "Pause the video" : "Play the video"}
				className="absolute right-3 bottom-3 flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
			>
				<Icon className="size-4" fill="currentColor" strokeWidth={0} />
			</button>
		</div>
	);
}
