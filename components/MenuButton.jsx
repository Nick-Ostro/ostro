"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { ALargeSmall, ArrowLeft, BadgeCheck, CornerDownLeft, Link, Mail, PaintBucket, SquareRoundCorner, Trash2 } from "lucide-react";
import ImageFavicon from "@/components/ImageFavicon";
import { ButtonFormat } from "@/components/MenuFormat";
import { ALIGNMENTS } from "@/components/MenuImage";
import IconTextColor from "@/components/IconTextColor";
import PanelColor, { getPanelColors } from "@/components/PanelColor";
import { MAX_BUTTON_RADIUS, isButtonLink } from "@/lib/buttons";
import { TEXT_SIZE_LABELS } from "@/lib/custom-styles";
import { findButton } from "@/lib/editor-button";
import { deleteBlock } from "@/lib/editor-undo-delete";
import { formatLinkUrl, normalizeUrl } from "@/lib/links";
import { getEmailTheme, resolveTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";

const SIZES = ["small", "normal", "large", "xlarge"];

// The toolbar of the button being written in (lib/editor-button.js), above it: where it sits in the column, where it
// goes, and a way to delete it. Its link opens a field, as the format menu's does, and so do Enter in the button's text
// while it has no link and ⌘K. actionLink: { href, label }, the link Ostro fills in for each reader of the email
// (lib/action-links.js), which its button keeps: the toolbar says what it does instead of where it goes, and has no field.
// newsletter: whose colors its color choices offer first. Colors set here are the button's own, background and text
// each, until set back to the theme's.
export default function MenuButton({ editor, isEditingLink, onEditLink, actionLink = null, newsletter = null }) {
	const menuRef = useRef(null);
	// "background", "text", "size" or "radius": its choices, shown in place of the buttons.
	const [panel, setPanel] = useState(null);
	const colors = useMemo(() => getPanelColors(newsletter), [newsletter]);
	// The newsletter's corners, where the slider starts on a button without its own.
	const themeRadius = useMemo(() => getEmailTheme(resolveTheme(newsletter?.theme)).radius.button, [newsletter]);
	const button = useEditorState({ editor, selector: ({ editor: current }) => readButton(current.state) });
	const isAction = Boolean(actionLink) && button?.href === actionLink.href;
	const options = useMemo(
		() => ({
			placement: "top",
			offset: 8,
			flip: true,
			shift: { padding: 8 },
			// A link field opened while the toolbar was hidden, as the review step's fix does, takes the focus once it shows.
			onShow: () => focusField(menuRef.current?.querySelector("input")),
			onHide: () => {
				onEditLink(false);
				setPanel(null);
			},
		}),
		[onEditLink]
	);
	// Above the button itself, rather than the caret moving along its text.
	const getReference = useCallback(() => {
		const found = findButton(editor.state);
		const element = found && editor.view.nodeDOM(found.pos)?.firstElementChild;
		return element && { getBoundingClientRect: () => element.getBoundingClientRect(), getClientRects: () => [element.getBoundingClientRect()] };
	}, [editor]);

	// As with the format menu, appended to the body: the focus leaving both the editor and the toolbar hides it.
	useEffect(() => {
		function isInside(node) {
			return node instanceof Node && (editor.view.dom.contains(node) || Boolean(menuRef.current?.contains(node)));
		}

		function onFocusOut(event) {
			if (editor.isDestroyed || !isInside(event.target) || isInside(event.relatedTarget)) return;
			editor.view.dispatch(editor.state.tr.setMeta(MENU_KEY, "hide"));
		}

		document.addEventListener("focusout", onFocusOut);
		return () => document.removeEventListener("focusout", onFocusOut);
	}, [editor]);

	// A color changes without taking the focus back from its hex code or the system's color picker.
	function change(attrs, { isFocused = true } = {}) {
		const chain = editor.chain();
		(isFocused ? chain.focus() : chain)
			.command(({ tr, state }) => {
				const found = findButton(state);
				if (found) tr.setNodeMarkup(found.pos, undefined, { ...found.node.attrs, ...attrs });
				return Boolean(found);
			})
			.run();
	}

	function applyLink(event) {
		event.preventDefault();
		change({ href: normalizeUrl(new FormData(event.currentTarget).get("href")) });
		onEditLink(false);
	}

	function closeLink() {
		onEditLink(false);
		editor.commands.focus();
	}

	function closePanel() {
		setPanel(null);
		editor.commands.focus();
	}

	function remove() {
		const found = findButton(editor.state);
		if (found) deleteBlock(editor, found.pos);
	}

	return (
		<BubbleMenu
			editor={editor}
			pluginKey={MENU_KEY}
			shouldShow={shouldShowMenu}
			getReferencedVirtualElement={getReference}
			appendTo={getBody}
			options={options}
			className="z-50"
		>
			<div
				ref={menuRef}
				onMouseDown={keepFocus}
				className="flex items-center gap-0.5 rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg"
			>
				{panel === "size" && !isEditingLink ? (
					<div className="flex items-center gap-0.5" role="group" aria-label="Button size">
						<ButtonFormat label="Back" onClick={() => closePanel()}>
							<ArrowLeft />
						</ButtonFormat>
						{SIZES.map((size) => (
							<button
								key={size}
								type="button"
								aria-pressed={(button?.size ?? "normal") === size}
								onClick={() => change({ size: size === "normal" ? null : size })}
								className={cn(
									"h-8 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
									(button?.size ?? "normal") === size && "bg-accent text-foreground"
								)}
							>
								{TEXT_SIZE_LABELS[size]}
							</button>
						))}
					</div>
				) : panel === "radius" && !isEditingLink ? (
					<PanelRadius
						value={button?.radius ?? null}
						themeRadius={themeRadius}
						onChange={(radius) => change({ radius }, { isFocused: false })}
						onClose={closePanel}
					/>
				) : panel && !isEditingLink ? (
					<PanelColor
						label={panel === "background" ? "Button color" : "Text color"}
						value={button?.[panel] ?? null}
						colors={colors}
						onChange={(color) => change({ [panel]: color }, { isFocused: false })}
						onClose={closePanel}
					/>
				) : isEditingLink && !isAction ? (
					<form onSubmit={applyLink} className="flex items-center gap-0.5">
						<input
							ref={focusField}
							name="href"
							type="text"
							inputMode="url"
							defaultValue={button?.href ?? ""}
							placeholder="Paste a link"
							aria-label="Button link"
							onKeyDown={(event) => event.key === "Escape" && closeLink()}
							autoCapitalize="off"
							autoComplete="off"
							autoCorrect="off"
							spellCheck={false}
							className="h-8 w-60 bg-transparent px-2 text-base outline-none placeholder:text-muted-foreground md:text-sm"
						/>
						<ButtonFormat label="Apply link" type="submit">
							<CornerDownLeft />
						</ButtonFormat>
					</form>
				) : (
					<>
						{ALIGNMENTS.map(({ value, label, icon: Icon }) => (
							<ButtonFormat key={value} label={label} isActive={button?.align === value} onClick={() => change({ align: value })}>
								<Icon />
							</ButtonFormat>
						))}
						<span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
						<ButtonFormat label="Button color" isActive={Boolean(button?.background)} onClick={() => setPanel("background")}>
							<PaintBucket style={button?.background ? { color: button.background } : undefined} />
						</ButtonFormat>
						<ButtonFormat label="Text color" isActive={Boolean(button?.text)} onClick={() => setPanel("text")}>
							<IconTextColor color={button?.text ?? null} />
						</ButtonFormat>
						<ButtonFormat label="Button size" isActive={Boolean(button?.size)} onClick={() => setPanel("size")}>
							<ALargeSmall />
						</ButtonFormat>
						<ButtonFormat label="Corners" isActive={button?.radius !== null && button?.radius !== undefined} onClick={() => setPanel("radius")}>
							<SquareRoundCorner />
						</ButtonFormat>
						<span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
						{isAction ? <LabelActionLink label={actionLink.label} /> : <ButtonLink href={button?.href} onClick={() => onEditLink(true)} />}
						<ButtonFormat label="Delete button" onClick={remove}>
							<Trash2 />
						</ButtonFormat>
					</>
				)}
			</div>
		</BubbleMenu>
	);
}

// The button's corners, from square to round ends: a slider that starts at the newsletter's corners while the button
// has none of its own, Round for a pill whatever its height, and Default back to the newsletter's.
function PanelRadius({ value, themeRadius, onChange, onClose }) {
	const isFull = value === "full";
	const pixels = value === null ? Math.min(themeRadius, MAX_BUTTON_RADIUS) : isFull ? MAX_BUTTON_RADIUS : Number(value);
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
				onChange={(event) => onChange(event.target.value)}
				className="w-32 accent-foreground"
			/>
			<span className="w-9 text-right font-mono text-xs text-muted-foreground tabular-nums">{isFull ? "Round" : `${pixels}px`}</span>
			{option("Square", value === "0", () => onChange("0"))}
			{option("Round", isFull, () => onChange("full"))}
			{option("Default", value === null, () => onChange(null))}
		</div>
	);
}

// Where the button goes, with its site's icon, or a way to add it.
function ButtonLink({ href, onClick }) {
	const isMail = /^mailto:/i.test(href ?? "");
	const host = isButtonLink(href) && !isMail ? getHost(href) : null;
	const text = !isButtonLink(href) ? "Add a link" : isMail ? href.slice("mailto:".length) : formatLinkUrl(href);
	return (
		<button
			type="button"
			onClick={onClick}
			title={isButtonLink(href) ? `Link: ${href}` : "Add a link"}
			className="flex h-8 max-w-40 min-w-0 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground sm:max-w-56"
		>
			{host ? <ImageFavicon domain={host} size={14} /> : isMail ? <Mail className="size-4 shrink-0" /> : <Link className="size-4 shrink-0" />}
			<span className="truncate">{text}</span>
		</button>
	);
}

// Each reader gets their own link there, so it says what it does.
function LabelActionLink({ label }) {
	return (
		<span
			title="Each reader gets their own link"
			className="flex h-8 max-w-40 min-w-0 items-center gap-1.5 px-2 text-sm text-muted-foreground sm:max-w-56"
		>
			<BadgeCheck className="size-4 shrink-0" />
			<span className="truncate">{label}</span>
		</span>
	);
}

function readButton(state) {
	const found = findButton(state);
	const { href, align, background, text, size, radius } = found?.node.attrs ?? {};
	return found && { href, align, background, text, size, radius };
}

function getHost(href) {
	try {
		return new URL(href).hostname;
	} catch {
		return null;
	}
}

function shouldShowMenu({ editor, element, view, state }) {
	if (!editor.isEditable || !findButton(state)) return false;
	return view.hasFocus() || element.contains(document.activeElement);
}

// The editor's card clips its overflow, which would cut the toolbar off at the top of the content.
function getBody() {
	return document.body;
}

// Without scrolling: the toolbar shows where it last was, at first the end of the page, before it's placed above its
// button, which is in view.
function focusField(input) {
	input?.focus({ preventScroll: true });
}

// A press on the toolbar leaves the focus in the button's text, so only the link field takes it.
function keepFocus(event) {
	if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
}

const MENU_KEY = "buttonMenu";
