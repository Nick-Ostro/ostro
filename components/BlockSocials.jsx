"use client";

import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { AlignCenter, AlignLeft, AlignRight, ArrowLeft, Copy, Link, PaintBucket, Plus, Shapes, Trash2, X } from "lucide-react";
import IconTextColor from "@/components/IconTextColor";
import { ButtonFormat } from "@/components/MenuFormat";
import PanelColor, { getPanelColors } from "@/components/PanelColor";
import { SOCIAL_NETWORKS, getSocialNetwork } from "@/lib/social-icons";
import {
	MAX_SOCIAL_ICONS,
	SOCIAL_SHAPES,
	SOCIAL_SHAPE_LABELS,
	SOCIAL_SIZES,
	SOCIAL_SIZE_LABELS,
	getSocialColors,
	getSocialIconUrl,
	readSocialUrl,
	readSocialsSettings,
} from "@/lib/socials";
import { Socials } from "@/lib/editor-socials";
import { deleteBlock } from "@/lib/editor-undo-delete";
import { getFixedMode, resolveTheme } from "@/lib/themes";
import { useIsInside, useToolbarPlace } from "@/lib/use-block-toolbar";
import { cn } from "@/lib/utils";

const ALIGNMENTS = [
	{ value: "left", label: "Align left", icon: AlignLeft },
	{ value: "center", label: "Center", icon: AlignCenter },
	{ value: "right", label: "Align right", icon: AlignRight },
];
const WHOLE = { isWhole: true };

// Social icons in the editor as emails show them, with a toolbar while the row is selected: each icon's network and
// link, the shape, size, colors and alignment, and duplicate and delete. An icon without a link yet shows faded, and
// emails and the website leave it out.
export default function BlockSocials({ node, updateAttributes, editor, getPos, extension }) {
	const toolbar = useRef(null);
	const [panel, setPanel] = useState(null);
	const isActive = useIsInside(editor, getPos, node, toolbar, () => setPanel(null), WHOLE);
	const place = useToolbarPlace(editor, getPos, isActive, node);
	const { newsletter } = extension.options;
	const colors = useMemo(() => getPanelColors(newsletter), [newsletter]);
	const themeColors = useMemo(() => {
		const resolved = resolveTheme(newsletter?.theme);
		const { colors: mode } = resolved.modes[getFixedMode(resolved) ?? "light"];
		return { text: mode.text, background: mode.background };
	}, [newsletter]);
	const settings = readSocialsSettings(node.attrs);
	const { icons } = node.attrs;
	const size = SOCIAL_SIZES[settings.size];

	function change(attrs) {
		updateAttributes(attrs);
	}

	function changeIcon(index, values) {
		change({ icons: icons.map((icon, at) => (at === index ? { ...icon, ...values } : icon)) });
	}

	function run(action) {
		const pos = getPos();
		if (typeof pos === "number") action(pos);
	}

	return (
		<NodeViewWrapper data-socials="" data-align={settings.align === "center" ? undefined : settings.align} className="relative">
			{icons.map(({ network, url }, index) => {
				const picture = getSocialIconUrl({ network, shape: settings.shape, ...getSocialColors(settings, network, themeColors) });
				const hasLink = Boolean(readSocialUrl(network, url));
				return (
					// eslint-disable-next-line @next/next/no-img-element -- Ostro's own picture, as emails show it
					<img
						key={`${network}-${index}`}
						src={picture}
						width={size}
						height={size}
						alt={getSocialNetwork(network)?.label ?? network}
						title={hasLink ? url : `${getSocialNetwork(network)?.label}: add its link`}
						className={cn(!hasLink && "opacity-40")}
					/>
				);
			})}
			{icons.length === 0 && <span className="text-sm text-muted-foreground">Add an icon from the toolbar</span>}
			{isActive &&
				editor.isEditable &&
				place &&
				createPortal(
					<div
						ref={toolbar}
						style={{ left: place.left, top: place.top }}
						contentEditable={false}
						onMouseDown={(event) => {
							if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)) event.preventDefault();
						}}
						className={cn(
							"absolute z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-full gap-0.5 rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-lg",
							panel === "links" ? "flex-col items-stretch" : "items-center"
						)}
						role="toolbar"
						aria-label="Social icons"
					>
						{panel === "links" ? (
							<PanelLinks icons={icons} onChange={changeIcon} onIcons={(next) => change({ icons: next })} onClose={() => setPanel(null)} />
						) : panel === "shape" ? (
							<Choices
								label="Shape"
								options={SOCIAL_SHAPES.map((value) => ({ value, label: SOCIAL_SHAPE_LABELS[value] }))}
								value={settings.shape}
								onPick={(shape) => change({ shape: shape === "circle" ? null : shape })}
								onClose={() => setPanel(null)}
							/>
						) : panel === "size" ? (
							<Choices
								label="Size"
								options={Object.keys(SOCIAL_SIZES).map((value) => ({ value, label: SOCIAL_SIZE_LABELS[value] }))}
								value={settings.size}
								onPick={(value) => change({ size: value === "medium" ? null : value })}
								onClose={() => setPanel(null)}
							/>
						) : panel === "bg" ? (
							<div className="flex items-center gap-1">
								<PanelColor
									label={settings.shape === "none" ? "Icon color" : "Shape color"}
									value={settings.bg === "brand" ? null : settings.bg}
									colors={colors}
									onChange={(bg) => change({ bg })}
									onClose={() => setPanel(null)}
								/>
								<Choice isActive={settings.bg === "brand"} onClick={() => change({ bg: settings.bg === "brand" ? null : "brand" })}>
									Brand colors
								</Choice>
							</div>
						) : panel === "fg" ? (
							<PanelColor label="Icon color" value={settings.fg} colors={colors} onChange={(fg) => change({ fg })} onClose={() => setPanel(null)} />
						) : (
							<>
								<ButtonFormat label="Links" onClick={() => setPanel("links")}>
									<Link />
								</ButtonFormat>
								<ButtonFormat label="Shape" isActive={settings.shape !== "circle"} onClick={() => setPanel("shape")}>
									<Shapes />
								</ButtonFormat>
								<ButtonFormat label="Size" isActive={settings.size !== "medium"} onClick={() => setPanel("size")}>
									<span aria-hidden="true" className="text-xs font-semibold">
										{SOCIAL_SIZE_LABELS[settings.size][0]}
									</span>
								</ButtonFormat>
								<ButtonFormat label={settings.shape === "none" ? "Icon color" : "Shape color"} isActive={Boolean(settings.bg)} onClick={() => setPanel("bg")}>
									<PaintBucket />
								</ButtonFormat>
								{settings.shape !== "none" && (
									<ButtonFormat label="Icon color" isActive={Boolean(settings.fg)} onClick={() => setPanel("fg")}>
										<IconTextColor color={settings.fg} />
									</ButtonFormat>
								)}
								<span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />
								{ALIGNMENTS.map(({ value, label, icon: Icon }) => (
									<ButtonFormat key={value} label={label} isActive={settings.align === value} onClick={() => change({ align: value === "center" ? null : value })}>
										<Icon />
									</ButtonFormat>
								))}
								<span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />
								<ButtonFormat label="Duplicate (⌘D)" onClick={() => run((pos) => editor.chain().focus().duplicateBlock(pos).run())}>
									<Copy />
								</ButtonFormat>
								<ButtonFormat label="Delete" onClick={() => run((pos) => deleteBlock(editor, pos))}>
									<Trash2 />
								</ButtonFormat>
							</>
						)}
					</div>,
					place.container
				)}
		</NodeViewWrapper>
	);
}

// Each icon's network and link, one per line, with a way to take it out, and Add icon under them.
function PanelLinks({ icons, onChange, onIcons, onClose }) {
	return (
		<div className="flex w-[min(28rem,calc(100vw-3rem))] flex-col gap-1 p-1">
			<div className="flex items-center gap-1">
				<ButtonFormat label="Back" onClick={onClose}>
					<ArrowLeft />
				</ButtonFormat>
				<span className="text-xs font-semibold text-muted-foreground">Links</span>
			</div>
			{icons.map(({ network, url }, index) => {
				const hint = getSocialNetwork(network)?.hint ?? "";
				const isValid = !url || Boolean(readSocialUrl(network, url));
				return (
					// Icons have no ids, and their order is what's edited.
					<div key={index} className="flex items-center gap-1">
						<select
							aria-label="Network"
							value={network}
							onChange={(event) => onChange(index, { network: event.target.value })}
							className="h-8 w-32 shrink-0 rounded-md border bg-background px-1.5 text-sm"
						>
							{SOCIAL_NETWORKS.map(({ id, label }) => (
								<option key={id} value={id}>
									{label}
								</option>
							))}
						</select>
						<input
							aria-label={`${getSocialNetwork(network)?.label} link`}
							aria-invalid={!isValid}
							value={url}
							placeholder={network === "email" ? "you@example.com" : `${hint}…`}
							onChange={(event) => onChange(index, { url: event.target.value })}
							onBlur={() => {
								const normalized = readSocialUrl(network, url);
								if (normalized && normalized !== url) onChange(index, { url: normalized });
							}}
							className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm aria-invalid:border-destructive"
						/>
						<ButtonFormat label="Remove icon" onClick={() => onIcons(icons.filter((_, at) => at !== index))}>
							<X />
						</ButtonFormat>
					</div>
				);
			})}
			{icons.length < MAX_SOCIAL_ICONS && (
				<button
					type="button"
					onClick={() => onIcons([...icons, { network: nextNetwork(icons), url: "" }])}
					className="flex h-8 items-center gap-1.5 self-start rounded-lg px-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
				>
					<Plus className="size-4" />
					Add icon
				</button>
			)}
		</div>
	);
}

// The first network the row doesn't have yet.
function nextNetwork(icons) {
	const used = new Set(icons.map(({ network }) => network));
	return SOCIAL_NETWORKS.find(({ id }) => !used.has(id))?.id ?? "website";
}

function Choices({ label, options, value, onPick, onClose }) {
	return (
		<div className="flex items-center gap-0.5" role="group" aria-label={label}>
			<ButtonFormat label="Back" onClick={onClose}>
				<ArrowLeft />
			</ButtonFormat>
			{options.map((option) => (
				<Choice key={option.value} isActive={value === option.value} onClick={() => onPick(option.value)}>
					{option.label}
				</Choice>
			))}
		</div>
	);
}

function Choice({ isActive, onClick, children }) {
	return (
		<button
			type="button"
			aria-pressed={isActive}
			onClick={onClick}
			className={cn(
				"h-8 rounded-lg px-2.5 text-xs whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
				isActive && "bg-accent text-foreground"
			)}
		>
			{children}
		</button>
	);
}

// newsletter: whose theme colors the icons start in, and whose colors the panels offer first.
export const SocialsBlock = Socials.extend({
	addOptions() {
		return { newsletter: null };
	},

	addNodeView() {
		return ReactNodeViewRenderer(BlockSocials);
	},
});

