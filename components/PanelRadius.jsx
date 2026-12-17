"use client";

import { ArrowLeft } from "lucide-react";
import { ButtonFormat } from "@/components/MenuFormat";
import { MAX_BUTTON_RADIUS } from "@/lib/buttons";
import { cn } from "@/lib/utils";

// A button's or a picture's corners in a toolbar, in place of its buttons, from square to round ends: a slider that
// starts at start while it has none of its own, Round for round ends whatever its size, and Default back to the
// newsletter's. value: "0" to "40", "full", or null. A picture is square without corners of its own (isSquareDefault):
// Square is its default, with no Default beside it.
export default function PanelRadius({ value, start = 0, onChange, onClose, isSquareDefault = false }) {
	const isFull = value === "full";
	const pixels = value === null ? Math.min(start, MAX_BUTTON_RADIUS) : isFull ? MAX_BUTTON_RADIUS : Number(value);
	const isSquare = value === "0" || (isSquareDefault && value === null);
	const option = (label, isActive, onClick) => (
		<button
			type="button"
			aria-pressed={isActive}
			onClick={onClick}
			className={cn(
				"h-8 rounded-lg px-2 text-xs text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
				isActive && "bg-accent text-foreground"
			)}
		>
			{label}
		</button>
	);
	return (
		<div className="flex items-center gap-1">
			<ButtonFormat label="Back" onClick={onClose}>
				<ArrowLeft />
			</ButtonFormat>
			<span className="pr-1 text-xs font-semibold text-muted-foreground">Corners</span>
			<input
				type="range"
				min={0}
				max={MAX_BUTTON_RADIUS}
				step={1}
				value={pixels}
				aria-label="Corner radius"
				onChange={(event) => onChange(isSquareDefault && event.target.value === "0" ? null : event.target.value)}
				className="w-32 accent-foreground"
			/>
			<span className="w-9 text-right font-mono text-xs text-muted-foreground tabular-nums">{isFull ? "Round" : `${pixels}px`}</span>
			{option("Square", isSquare, () => onChange(isSquareDefault ? null : "0"))}
			{option("Round", isFull, () => onChange("full"))}
			{!isSquareDefault && option("Default", value === null, () => onChange(null))}
		</div>
	);
}
