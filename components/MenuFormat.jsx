"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { NodeSelection } from "@tiptap/pm/state";
import {
	ALargeSmall,
	AlignCenter,
	AlignLeft,
	AlignRight,
	ArrowLeft,
	Bold,
	CornerDownLeft,
	Heading1,
	Heading2,
	Heading3,
	Italic,
	Link,
	SquareDashed,
	Strikethrough,
	TextQuote,
	Unlink,
} from "lucide-react";
import { isInSection } from "@/components/BlockSection";
import IconTextColor from "@/components/IconTextColor";
import PanelColor, { getPanelColors } from "@/components/PanelColor";
import { TEXT_SIZE_LABELS } from "@/lib/custom-styles";
import { findButton } from "@/lib/editor-button";
import { normalizeUrl } from "@/lib/links";
import { cn } from "@/lib/utils";

const SIZES = ["small", "normal", "large", "xlarge"];
const TEXT_ALIGNMENTS = [
	{ value: null, label: "Align left", icon: AlignLeft },
	{ value: "center", label: "Center", icon: AlignCenter },
	{ value: "right", label: "Align right", icon: AlignRight },
];

// newsletter: whose colors the text color offers first.
export default function MenuFormat({ editor, isEditingLink, onEditLink, newsletter = null }) {
	const menuRef = useRef(null);
	// The text color's or the size's choices, shown in place of the buttons.
	const [panel, setPanel] = useState(null);
	const colors = useMemo(() => getPanelColors(newsletter), [newsletter]);
	const state = useEditorState({
		editor,
		selector: ({ editor: current }) => ({
			isBold: current.isActive("bold"),
			isItalic: current.isActive("italic"),
			isStrike: current.isActive("strike"),
			isLink: current.isActive("link"),
			href: current.getAttributes("link").href ?? "",
			isTitle: current.isActive("heading", { level: 1 }),
			isHeading: current.isActive("heading", { level: 2 }),
			isSubheading: current.isActive("heading", { level: 3 }),
			isQuote: current.isActive("blockquote"),
			color: current.getAttributes("textColor").color ?? null,
			size: readBlockSize(current),
			align: current.state.selection.$from.parent.attrs.textAlign ?? null,
			// The blocks selected into a section of their own (components/BlockSection.jsx), whose settings open.
			canMakeSection: !isInSection(current.state) && current.can().wrapIn("section"),
		}),
	});
	const options = useMemo(
		() => ({
			placement: "top",
			offset: 8,
			flip: true,
			shift: { padding: 8 },
			onHide: () => {
				onEditLink(false);
				setPanel(null);
			},
		}),
		[onEditLink]
	);

	// TipTap hides the menu when the editor loses its focus, unless the focus lands inside the menu's parent: the body
	// here, so any button on the page. It doesn't see the focus leave the link field either. The campaign's steps hide
	// the editor without unmounting it, so the menu goes once the focus is in neither the editor nor the menu.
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

	function closeLink() {
		onEditLink(false);
		editor.commands.focus();
	}

	function applyLink(event) {
		event.preventDefault();
		const href = normalizeUrl(new FormData(event.currentTarget).get("href"));
		const chain = editor.chain().focus().extendMarkRange("link");
		(href ? chain.setLink({ href }) : chain.unsetLink()).run();
		onEditLink(false);
	}

	function removeLink() {
		editor.chain().focus().extendMarkRange("link").unsetLink().run();
		onEditLink(false);
	}

	return (
		<BubbleMenu editor={editor} pluginKey={MENU_KEY} shouldShow={shouldShowMenu} appendTo={getBody} options={options} className="z-50">
			<div
				ref={menuRef}
				onMouseDown={keepFocus}
				className="flex items-center gap-0.5 rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg"
			>
				{panel === "color" && !isEditingLink ? (
					<PanelColor
						label="Text color"
						value={state.color}
						colors={colors}
						onChange={(color) => editor.chain().setTextColor(color).run()}
						onClose={() => {
							setPanel(null);
							editor.commands.focus();
						}}
					/>
				) : panel === "size" && !isEditingLink ? (
					<div className="flex items-center gap-0.5" role="group" aria-label="Text size">
						<ButtonFormat label="Back" onClick={() => setPanel(null)}>
							<ArrowLeft />
						</ButtonFormat>
						{SIZES.map((size) => (
							<button
								key={size}
								type="button"
								aria-pressed={state.size === size}
								onClick={() => editor.chain().focus().setTextSize(size).run()}
								className={cn(
									"h-8 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
									state.size === size && "bg-accent text-foreground"
								)}
							>
								{TEXT_SIZE_LABELS[size]}
							</button>
						))}
					</div>
				) : panel === "align" && !isEditingLink ? (
					<div className="flex items-center gap-0.5" role="group" aria-label="Alignment">
						<ButtonFormat label="Back" onClick={() => setPanel(null)}>
							<ArrowLeft />
						</ButtonFormat>
						{TEXT_ALIGNMENTS.map(({ value, label, icon: Icon }) => (
							<ButtonFormat key={label} label={label} isActive={state.align === value} onClick={() => editor.chain().focus().setTextAlign(value).run()}>
								<Icon />
							</ButtonFormat>
						))}
					</div>
				) : isEditingLink ? (
					<form onSubmit={applyLink} className="flex items-center gap-0.5">
						<input
							name="href"
							type="text"
							inputMode="url"
							autoFocus
							defaultValue={state.href}
							placeholder="Paste a link"
							aria-label="Link"
							onKeyDown={(event) => event.key === "Escape" && closeLink()}
							className="h-8 w-60 bg-transparent px-2 text-sm outline-none placeholder:text-muted-foreground"
						/>
						{state.isLink && (
							<ButtonFormat label="Remove link" onClick={removeLink}>
								<Unlink />
							</ButtonFormat>
						)}
						<ButtonFormat label="Apply link" type="submit">
							<CornerDownLeft />
						</ButtonFormat>
					</form>
				) : (
					<>
						<ButtonFormat label="Bold" isActive={state.isBold} onClick={() => editor.chain().focus().toggleBold().run()}>
							<Bold />
						</ButtonFormat>
						<ButtonFormat
							label="Italic"
							isActive={state.isItalic}
							onClick={() => editor.chain().focus().toggleItalic().run()}
						>
							<Italic />
						</ButtonFormat>
						<ButtonFormat
							label="Strikethrough"
							isActive={state.isStrike}
							onClick={() => editor.chain().focus().toggleStrike().run()}
						>
							<Strikethrough />
						</ButtonFormat>
						<ButtonFormat label="Link (⌘K)" isActive={state.isLink} onClick={() => onEditLink(true)}>
							<Link />
						</ButtonFormat>
						<ButtonFormat label="Text color" isActive={Boolean(state.color)} onClick={() => setPanel("color")}>
							<IconTextColor color={state.color} />
						</ButtonFormat>
						<ButtonFormat label="Text size" isActive={state.size !== "normal"} onClick={() => setPanel("size")}>
							<ALargeSmall />
						</ButtonFormat>
						<ButtonFormat label="Alignment" isActive={state.align !== null} onClick={() => setPanel("align")}>
							<AlignIcon align={state.align} />
						</ButtonFormat>
						<span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
						<ButtonFormat
							label="Heading 1"
							isActive={state.isTitle}
							onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
						>
							<Heading1 />
						</ButtonFormat>
						<ButtonFormat
							label="Heading 2"
							isActive={state.isHeading}
							onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
						>
							<Heading2 />
						</ButtonFormat>
						<ButtonFormat
							label="Heading 3"
							isActive={state.isSubheading}
							onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
						>
							<Heading3 />
						</ButtonFormat>
						<ButtonFormat
							label="Quote"
							isActive={state.isQuote}
							onClick={() => editor.chain().focus().toggleBlockquote().run()}
						>
							<TextQuote />
						</ButtonFormat>
						{state.canMakeSection && (
							<>
								<span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
								<ButtonFormat label="Who sees this" onClick={() => editor.chain().focus().wrapIn("section", { isNew: true }).run()}>
									<SquareDashed />
								</ButtonFormat>
							</>
						)}
					</>
				)}
			</div>
		</BubbleMenu>
	);
}

export function ButtonFormat({ label, isActive, type = "button", onClick, children }) {
	return (
		<button
			type={type}
			aria-label={label}
			title={label}
			aria-pressed={isActive}
			onClick={onClick}
			className={cn(
				"grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground [&_svg]:size-4",
				isActive && "bg-accent text-foreground"
			)}
		>
			{children}
		</button>
	);
}

function AlignIcon({ align }) {
	const Icon = TEXT_ALIGNMENTS.find(({ value }) => value === align)?.icon ?? AlignLeft;
	return <Icon />;
}

// The size of the block the selection starts in, a paragraph's or a heading's, "normal" without one.
function readBlockSize(editor) {
	const { $from } = editor.state.selection;
	return $from.parent.attrs.size ?? "normal";
}

// The editor's card clips its overflow, which would cut the menu off at the top of the content.
function getBody() {
	return document.body;
}

// A press on the menu leaves the focus where it was, as Safari and Firefox do for buttons anyway, so only the link field
// takes it from the editor.
function keepFocus(event) {
	if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
}

// Text selections only: images and dividers have nothing to format, and buttons have their own toolbar
// (components/MenuButton.jsx).
// It stays while the focus is in it, as in a color's hex code or the system's color picker.
function shouldShowMenu({ editor, element, view, state, from, to }) {
	if (!editor.isEditable || from === to || state.selection instanceof NodeSelection || findButton(state)) return false;
	return view.hasFocus() || element.contains(document.activeElement);
}

const MENU_KEY = "formatMenu";
