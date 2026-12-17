"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";
import { ArrowLeft, Check, PaintBucket, Palette, Plus, Scan, Square, SquareRoundCorner, Ungroup } from "lucide-react";
import IconTextColor from "@/components/IconTextColor";
import { ButtonFormat } from "@/components/MenuFormat";
import PanelColor, { getPanelColors } from "@/components/PanelColor";
import { BOX_COLORS, BOX_COLOR_LABELS, BOX_LIMITS, readBoxColor } from "@/lib/callouts";
import { Callout, getBoxVariables } from "@/lib/editor-callout";
import { getEmailTheme, getThemeVariables, resolveTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";

// What a box in the theme's color takes from the newsletter's theme (app/globals.css), as buttons do.
const THEME_VARIABLES = ["--primary", "--primary-foreground", "--theme-light-text"];
const BORDER_WIDTHS = [1, 2, 3, 4];
// Where the padding slider starts on a box without its own: the stylesheet's 1.5rem.
const DEFAULT_PADDING = 24;

// A box (lib/callouts.js) with its toolbar above it while the cursor is in it: its color, any background and text color
// of its own, its padding, corners and border, a block added at its end, and a way to take the box away.
export default function BlockCallout({ node, updateAttributes, editor, getPos, extension }) {
	const [panel, setPanel] = useState(null);
	const toolbar = useRef(null);
	const isActive = useIsInside(editor, getPos, node, toolbar, () => setPanel(null));
	const { newsletter } = extension.options;
	const color = readBoxColor(node.attrs.color);
	const themeStyle = useMemo(() => getThemeStyle(newsletter), [newsletter]);
	const colors = useMemo(() => getPanelColors(newsletter), [newsletter]);
	const themeRadius = useMemo(() => getEmailTheme(resolveTheme(newsletter?.theme)).radius.box, [newsletter]);
	const { background, text, padding, radius, border, borderWidth } = node.attrs;
	const place = useToolbarPlace(editor, getPos, isActive, node);

	function change(attrs) {
		updateAttributes(attrs);
	}

	function close() {
		setPanel(null);
	}

	// An empty paragraph at the box's end, with the cursor in it, ready for text or a block from /.
	function addBlock() {
		const pos = getPos();
		if (typeof pos !== "number") return;
		const end = pos + node.nodeSize - 1;
		editor
			.chain()
			.command(({ tr, state }) => {
				tr.insert(end, state.schema.nodes.paragraph.create());
				tr.setSelection(TextSelection.create(tr.doc, end + 1));
				return true;
			})
			.focus()
			.scrollIntoView()
			.run();
	}

	// The box's blocks back in the issue.
	function remove() {
		const pos = getPos();
		if (typeof pos !== "number") return;
		editor
			.chain()
			.focus()
			.command(({ tr }) => Boolean(tr.replaceWith(pos, pos + node.nodeSize, node.content)))
			.run();
	}

	return (
		<NodeViewWrapper
			data-callout=""
			data-color={color === "gray" ? undefined : color}
			data-bg={background ?? undefined}
			data-fg={text ?? undefined}
			style={{ ...themeStyle, ...getBoxVariables(node.attrs) }}
			className="relative"
		>
			{isActive && editor.isEditable && place && createPortal(
				<div
					ref={toolbar}
					style={{ left: place.left, top: place.top }}
					contentEditable={false}
					onMouseDown={(event) => {
						if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
					}}
					className="absolute z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-lg"
					role="toolbar"
					aria-label="Box"
				>
					{panel === "style" ? (
						<PanelStyle color={color} onPick={(next) => change({ color: next === "gray" ? null : next, background: null, text: null })} onClose={close} />
					) : panel === "background" ? (
						<PanelColor label="Background" value={background} colors={colors} onChange={(value) => change({ background: value })} onClose={close} />
					) : panel === "text" ? (
						<PanelColor label="Text color" value={text} colors={colors} onChange={(value) => change({ text: value })} onClose={close} />
					) : panel === "padding" ? (
						<PanelSlider
							label="Padding"
							value={padding}
							start={DEFAULT_PADDING}
							max={BOX_LIMITS.padding}
							onChange={(value) => change({ padding: value })}
							onClose={close}
						/>
					) : panel === "radius" ? (
						<PanelSlider
							label="Corners"
							value={radius}
							start={Math.min(themeRadius, BOX_LIMITS.radius)}
							max={BOX_LIMITS.radius}
							onChange={(value) => change({ radius: value })}
							onClose={close}
						/>
					) : panel === "border" ? (
						<PanelBorder
							color={border}
							width={borderWidth}
							colors={colors}
							onChange={(attrs) => change(attrs)}
							onWidthPanel={() => setPanel("borderWidth")}
							onClose={close}
						/>
					) : panel === "borderWidth" ? (
						<div className="flex items-center gap-0.5" role="group" aria-label="Border width">
							<ButtonFormat label="Back" onClick={() => setPanel("border")}>
								<ArrowLeft />
							</ButtonFormat>
							{BORDER_WIDTHS.map((width) => (
								<Choice key={width} isActive={(borderWidth ?? 1) === width} onClick={() => change({ borderWidth: width })}>
									{width}px
								</Choice>
							))}
						</div>
					) : (
						<>
							<ButtonFormat label={`Style: ${BOX_COLOR_LABELS[color]}`} isActive={color !== "gray"} onClick={() => setPanel("style")}>
								<Palette />
							</ButtonFormat>
							<ButtonFormat label="Background" isActive={Boolean(background)} onClick={() => setPanel("background")}>
								<PaintBucket />
							</ButtonFormat>
							<ButtonFormat label="Text color" isActive={Boolean(text)} onClick={() => setPanel("text")}>
								<IconTextColor color={text} />
							</ButtonFormat>
							<ButtonFormat label="Padding" isActive={padding !== null} onClick={() => setPanel("padding")}>
								<Scan />
							</ButtonFormat>
							<ButtonFormat label="Corners" isActive={radius !== null} onClick={() => setPanel("radius")}>
								<SquareRoundCorner />
							</ButtonFormat>
							<ButtonFormat label="Border" isActive={Boolean(border)} onClick={() => setPanel("border")}>
								<Square />
							</ButtonFormat>
							<span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />
							<ButtonFormat label="Add a block at the end" onClick={addBlock}>
								<Plus />
							</ButtonFormat>
							<ButtonFormat label="Remove the box, keep its content" onClick={remove}>
								<Ungroup />
							</ButtonFormat>
						</>
					)}
				</div>,
				place.container
			)}
			<NodeViewContent />
		</NodeViewWrapper>
	);
}

// Whether the cursor or a selected block is in the box, as the selection moves, or the toolbar's own field has focus.
// onLeave runs when it's neither.
function useIsInside(editor, getPos, node, toolbar, onLeave) {
	const [isInside, setIsInside] = useState(false);
	useEffect(() => {
		function check() {
			const pos = getPos();
			const { from, to } = editor.state.selection;
			const isOnToolbar = Boolean(toolbar.current?.contains(document.activeElement));
			const inside = typeof pos === "number" && (editor.isFocused || isOnToolbar) && from > pos && to < pos + node.nodeSize;
			setIsInside(inside);
			if (!inside) onLeave();
		}
		// Focus moves to the next element only after blur.
		function checkLater() {
			setTimeout(check, 0);
		}
		check();
		editor.on("selectionUpdate", check);
		editor.on("focus", check);
		editor.on("blur", checkLater);
		const element = toolbar.current;
		element?.addEventListener("focusout", checkLater);
		return () => {
			editor.off("selectionUpdate", check);
			editor.off("focus", check);
			editor.off("blur", checkLater);
			element?.removeEventListener("focusout", checkLater);
		};
	}, [editor, getPos, node, toolbar, onLeave]);
	return isInside;
}

// Above the box's middle, in the editor's parent, which holds the other toolbars and the blocks' grip: in the box, it
// would take the box's own colors.
function useToolbarPlace(editor, getPos, isActive, node) {
	const [place, setPlace] = useState(null);
	useLayoutEffect(() => {
		if (!isActive) return;
		function measure() {
			const pos = getPos();
			const element = typeof pos === "number" ? editor.view.nodeDOM(pos) : null;
			const container = editor.view.dom.parentElement;
			if (!(element instanceof HTMLElement) || !container) return setPlace(null);
			const box = element.getBoundingClientRect();
			const parent = container.getBoundingClientRect();
			setPlace({ container, left: Math.round(box.left - parent.left + box.width / 2), top: Math.round(box.top - parent.top - 8) });
		}
		measure();
		window.addEventListener("resize", measure);
		return () => window.removeEventListener("resize", measure);
	}, [editor, getPos, isActive, node]);
	return isActive ? place : null;
}

// The named colors, which follow the theme and its dark mode. Picking one clears the box's own colors.
function PanelStyle({ color, onPick, onClose }) {
	return (
		<div className="flex items-center gap-1">
			<ButtonFormat label="Back" onClick={onClose}>
				<ArrowLeft />
			</ButtonFormat>
			<div role="radiogroup" aria-label="Style" className="flex items-center gap-1">
				{BOX_COLORS.map((item) => (
					<button
						key={item}
						type="button"
						role="radio"
						aria-checked={color === item}
						aria-label={BOX_COLOR_LABELS[item]}
						title={BOX_COLOR_LABELS[item]}
						onClick={() => onPick(item)}
						className="group/swatch grid size-8 place-items-center rounded-lg outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
					>
						<span
							data-box-swatch={item}
							className={cn(
								"grid size-5 place-items-center rounded-full bg-(--box-background) shadow-border",
								color === item && "ring-2 ring-foreground ring-offset-1 ring-offset-popover"
							)}
						>
							{color === item && <Check aria-hidden="true" className={cn("size-3", item === "theme" ? "text-(--primary-foreground)" : "text-foreground")} />}
						</span>
					</button>
				))}
			</div>
		</div>
	);
}

// A size in pixels from 0 to max, starting where the box is drawn now, and Default back to the theme's.
function PanelSlider({ label, value, start, max, onChange, onClose }) {
	const shown = value ?? start;
	return (
		<div className="flex items-center gap-1">
			<ButtonFormat label="Back" onClick={onClose}>
				<ArrowLeft />
			</ButtonFormat>
			<span className="pr-1 text-xs font-semibold text-muted-foreground">{label}</span>
			<input
				type="range"
				min={0}
				max={max}
				step={1}
				value={shown}
				aria-label={label}
				onChange={(event) => onChange(Number(event.target.value))}
				className="w-32 accent-foreground"
			/>
			<span className="w-9 text-right font-mono text-xs text-muted-foreground tabular-nums">{shown}px</span>
			<Choice isActive={value === null} onClick={() => onChange(null)}>
				Default
			</Choice>
		</div>
	);
}

// A border's color, or none, and its width.
function PanelBorder({ color, width, colors, onChange, onWidthPanel, onClose }) {
	return (
		<div className="flex items-center gap-1">
			<PanelColor
				label="Border"
				resetLabel="None"
				value={color}
				colors={colors}
				onChange={(value) => onChange(value ? { border: value, borderWidth: width ?? 1 } : { border: null, borderWidth: null })}
				onClose={onClose}
			/>
			{color && (
				<Choice isActive={false} onClick={onWidthPanel}>
					{width ?? 1}px
				</Choice>
			)}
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
				"h-8 rounded-lg px-2 text-xs whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
				isActive && "bg-accent text-foreground"
			)}
		>
			{children}
		</button>
	);
}

function getThemeStyle(newsletter) {
	const variables = getThemeVariables(resolveTheme(newsletter?.theme));
	return Object.fromEntries(THEME_VARIABLES.filter((name) => variables[name]).map((name) => [name, variables[name]]));
}

// newsletter: whose theme colors the box and its toolbar show.
export const CalloutBlock = Callout.extend({
	addOptions() {
		return { newsletter: null };
	},

	addNodeView() {
		return ReactNodeViewRenderer(BlockCallout);
	},
});
