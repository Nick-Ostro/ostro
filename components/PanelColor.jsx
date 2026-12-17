"use client";

import { useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { ButtonFormat } from "@/components/MenuFormat";
import { normalizeHexColor } from "@/lib/colors";
import { resolveTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";

const PALETTE = ["#000000", "#ffffff", "#6b7280", "#dc2626", "#ea580c", "#ca8a04", "#16a34a", "#0d9488", "#2563eb", "#7c3aed", "#db2777"];

// The newsletter's own colors first, its accent and its text as its light mode paints them, then a few common ones,
// without the same color twice.
export function getPanelColors(newsletter) {
	const { colors } = resolveTheme(newsletter?.theme).modes.light;
	const brand = [colors.accent, colors.text].map(normalizeHexColor).filter(Boolean);
	return { brand: [...new Set(brand)], palette: PALETTE.filter((color) => !brand.includes(color)) };
}

// A color picked in a toolbar, in place of its buttons: the swatches, the system's picker and a hex code, and a way back
// to the theme's color. value: the color now, or null for the theme's. onChange(color or null) applies it at once.
export default function PanelColor({ label, value, colors, onChange, onClose, resetLabel = "Default" }) {
	const [text, setText] = useState(null);

	function commit() {
		const color = normalizeHexColor(text);
		if (color) onChange(color);
		setText(null);
	}

	return (
		<div className="flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-1">
			<ButtonFormat label="Back" onClick={onClose}>
				<ArrowLeft />
			</ButtonFormat>
			<span className="pr-1 text-xs font-semibold text-muted-foreground">{label}</span>
			<div className="flex items-center gap-1" role="group" aria-label={label}>
				{[...colors.brand, ...colors.palette].map((color, index) => (
					<Swatch key={color} color={color} isActive={value === color} isBrand={index < colors.brand.length} onClick={() => onChange(color)} />
				))}
				<label
					title="Pick a color"
					className="relative grid size-6 cursor-pointer place-items-center rounded-full shadow-border [background:conic-gradient(#ef4444,#eab308,#22c55e,#06b6d4,#3b82f6,#a855f7,#ef4444)]"
				>
					<span className="sr-only">Pick a color</span>
					<input
						type="color"
						value={value ?? "#000000"}
						onChange={(event) => onChange(event.target.value)}
						className="absolute inset-0 size-full cursor-pointer opacity-0"
					/>
				</label>
			</div>
			<input
				value={text ?? value ?? ""}
				placeholder="#hex"
				aria-label={`${label} hex code`}
				spellCheck={false}
				onChange={(event) => setText(event.target.value)}
				onBlur={commit}
				onKeyDown={(event) => {
					if (event.key !== "Enter") return;
					event.preventDefault();
					commit();
				}}
				className="h-8 w-20 rounded-md bg-transparent px-1.5 font-mono text-xs uppercase outline-none placeholder:normal-case placeholder:text-muted-foreground focus-visible:bg-background focus-visible:shadow-border"
			/>
			<button
				type="button"
				onClick={() => onChange(null)}
				aria-pressed={value === null}
				className={cn(
					"h-8 rounded-lg px-2 text-xs text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
					value === null && "bg-accent text-foreground"
				)}
			>
				{resetLabel}
			</button>
		</div>
	);
}

function Swatch({ color, isActive, isBrand, onClick }) {
	return (
		<button
			type="button"
			title={isBrand ? `${color.toUpperCase()}, from the newsletter's theme` : color.toUpperCase()}
			aria-label={color}
			aria-pressed={isActive}
			onClick={onClick}
			className={cn(
				"grid size-6 place-items-center rounded-full shadow-border transition-transform duration-150 ease-out active:scale-[0.96]",
				isBrand && "ring-2 ring-ring/40 ring-offset-1 ring-offset-popover"
			)}
			style={{ background: color }}
		>
			{isActive && <Check className="size-3.5" style={{ color: isLight(color) ? "#000000" : "#ffffff" }} />}
		</button>
	);
}

function isLight(hex) {
	const value = Number.parseInt(hex.slice(1), 16);
	const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
	return r * 0.299 + g * 0.587 + b * 0.114 > 160;
}
