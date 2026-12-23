"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useEditorState } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import { ArrowLeft, Copy, Minus, SquareDashedMousePointer, Trash2 } from "lucide-react";
import { ButtonFormat } from "@/components/MenuFormat";
import PanelColor, { getPanelColors } from "@/components/PanelColor";
import { DIVIDER_THICKNESSES } from "@/lib/custom-styles";
import { deleteBlock } from "@/lib/editor-undo-delete";
import { cn } from "@/lib/utils";

// What holds a block, and the name its select button gives it: columns are selected whole, not one column.
const HOLDERS = { columns: "columns", callout: "box", section: "section" };

// Pictures, buttons, columns and social icons have toolbars of their own (components/MenuImage.jsx,
// components/MenuButton.jsx, components/BlockColumns.jsx, components/BlockSocials.jsx).
const OWN_TOOLBARS = new Set(["image", "button", "columns", "socials"]);

// A block selected whole, as a click on its grip selects it (lib/editor-block-handle.js): a small bar above its left
// edge to duplicate it or delete it, and for a divider, its color and thickness (lib/editor-divider.js). newsletter:
// whose theme colors the color panel offers first.
export default function MenuBlock({ editor, newsletter }) {
	const menuRef = useRef(null);
	// The divider's panel open: "color" or "thickness", for the block at pos.
	const [panel, setPanel] = useState(null);
	const colors = useMemo(() => getPanelColors(newsletter), [newsletter]);
	const block = useEditorState({
		editor,
		selector: ({ editor: current }) => {
			const { selection } = current.state;
			if (!current.isEditable || !(selection instanceof NodeSelection)) return null;
			const { node, from } = selection;
			if (OWN_TOOLBARS.has(node.type.name)) return null;
			return {
				pos: from,
				isFocused: current.isFocused,
				isDivider: node.type.name === "horizontalRule",
				holder: findHolder(current.state.doc.resolve(from)),
				color: node.attrs.color ?? null,
				thickness: node.attrs.thickness ?? null,
			};
		},
		equalityFn: (a, b) => JSON.stringify(a) === JSON.stringify(b),
	});
	const shownPanel = block?.isDivider && panel?.pos === block.pos ? panel.name : null;
	// While the color panel's own fields have focus, the editor doesn't, and the bar stays.
	const pos = block && (block.isFocused || shownPanel) ? block.pos : null;
	const container = editor.isEditorContentInitialized ? editor.view.dom.parentElement : null;

	useLayoutEffect(() => {
		const menu = menuRef.current;
		if (!menu || pos === null) return;
		const element = editor.view.nodeDOM(pos);
		if (!(element instanceof HTMLElement)) return;
		const parent = menu.offsetParent?.getBoundingClientRect();
		const rect = element.getBoundingClientRect();
		if (!parent) return;
		menu.style.transform = `translate(${Math.round(rect.left - parent.left)}px, ${Math.round(rect.top - parent.top - menu.offsetHeight - 6)}px)`;
	}, [editor, pos, shownPanel]);

	if (!container || pos === null) return null;

	// The divider's attributes changed, keeping it selected so its bar stays.
	function change(attrs) {
		editor
			.chain()
			.command(({ tr }) => {
				const node = tr.doc.nodeAt(pos);
				if (!node) return false;
				tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...attrs });
				tr.setSelection(NodeSelection.create(tr.doc, pos));
				return true;
			})
			.run();
	}

	function close() {
		setPanel(null);
		editor.commands.focus();
	}

	return createPortal(
		<div
			ref={menuRef}
			onMouseDown={(event) => {
				if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
			}}
			role="toolbar"
			aria-label="Block"
			className="absolute top-0 left-0 z-30 flex items-center gap-0.5 rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-lg animate-in duration-150 fade-in-0"
		>
			{shownPanel === "color" ? (
				<PanelColor label="Divider color" value={block.color} colors={colors} onChange={(color) => change({ color })} onClose={close} />
			) : shownPanel === "thickness" ? (
				<div className="flex items-center gap-0.5" role="group" aria-label="Thickness">
					<ButtonFormat label="Back" onClick={close}>
						<ArrowLeft />
					</ButtonFormat>
					{DIVIDER_THICKNESSES.map((size) => (
						<button
							key={size}
							type="button"
							aria-pressed={(block.thickness ?? 1) === size}
							onClick={() => change({ thickness: size === 1 ? null : size })}
							className={cn(
								"grid h-8 w-10 place-items-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
								(block.thickness ?? 1) === size && "bg-accent text-foreground"
							)}
							title={`${size}px`}
						>
							<span aria-hidden="true" className="w-5 rounded-full bg-current" style={{ height: size }} />
							<span className="sr-only">{size} pixels</span>
						</button>
					))}
				</div>
			) : (
				<>
					{block.isDivider && (
						<>
							<ButtonFormat label="Divider color" isActive={Boolean(block.color)} onClick={() => setPanel({ name: "color", pos })}>
								<span aria-hidden="true" className="size-4 rounded-full shadow-border" style={{ background: block.color ?? "var(--border)" }} />
							</ButtonFormat>
							<ButtonFormat label="Thickness" isActive={Boolean(block.thickness)} onClick={() => setPanel({ name: "thickness", pos })}>
								<Minus strokeWidth={block.thickness ? Math.min(4, block.thickness) : 2} />
							</ButtonFormat>
							<span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />
						</>
					)}
					{block.holder && (
						<ButtonFormat
							label={`Select the ${HOLDERS[block.holder.name]}`}
							onClick={() => editor.chain().focus().setNodeSelection(block.holder.pos).run()}
						>
							<SquareDashedMousePointer />
						</ButtonFormat>
					)}
					<ButtonFormat label="Duplicate (⌘D)" onClick={() => editor.chain().focus().duplicateBlock(pos).run()}>
						<Copy />
					</ButtonFormat>
					<ButtonFormat label="Delete" onClick={() => deleteBlock(editor, pos)}>
						<Trash2 />
					</ButtonFormat>
				</>
			)}
		</div>,
		container
	);
}

// The box, columns or section the block at $pos is in, nearest first: { name, pos }, or null in the issue itself.
function findHolder($pos) {
	for (let depth = $pos.depth; depth >= 1; depth -= 1) {
		const { name } = $pos.node(depth).type;
		if (HOLDERS[name]) return { name, pos: $pos.before(depth) };
	}
	return null;
}
