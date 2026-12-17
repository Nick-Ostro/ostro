// The text color's button: an A over a bar, in the color the text has, or a rainbow while it has none.
export default function IconTextColor({ color = null }) {
	return (
		<span aria-hidden className="relative grid size-4 place-items-center">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
				<path d="M7 15 12 3l5 12" />
				<path d="M8.7 11h6.6" />
			</svg>
			<span
				className="absolute inset-x-0 bottom-0 h-[3px] rounded-full"
				style={{ background: color ?? "linear-gradient(90deg,#ef4444,#f59e0b,#eab308,#22c55e,#06b6d4,#3b82f6,#a855f7)" }}
			/>
		</span>
	);
}
