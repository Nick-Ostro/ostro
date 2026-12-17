"use client";

import { Monitor, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

const DEVICES = [
	{ value: "desktop", label: "Desktop", icon: Monitor },
	{ value: "mobile", label: "Mobile", icon: Smartphone },
];

// Whether the issue's editor shows at a computer's width or a phone's, in the campaign's top bar.
export default function ToggleDevice({ value, onChange }) {
	return (
		<div role="radiogroup" aria-label="Editor width" className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5">
			{DEVICES.map(({ value: device, label, icon: Icon }) => (
				<button
					key={device}
					type="button"
					role="radio"
					aria-checked={value === device}
					aria-label={label}
					title={label}
					onClick={() => onChange(device)}
					className={cn(
						"grid size-8 place-items-center rounded-md text-muted-foreground transition-[color,background-color,box-shadow] duration-150 hover:text-foreground [&_svg]:size-4",
						value === device && "bg-background text-foreground shadow-border"
					)}
				>
					<Icon aria-hidden="true" />
				</button>
			))}
		</div>
	);
}
