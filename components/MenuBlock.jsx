"use client";

import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useEditorState } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import { Copy, Trash2 } from "lucide-react";
import { ButtonFormat } from "@/components/MenuFormat";
import { deleteBlock } from "@/lib/editor-undo-delete";

// Pictures, buttons and columns have toolbars of their own (components/MenuImage.jsx, components/MenuButton.jsx,
// components/BlockColumns.jsx).
const OWN_TOOLBARS = new Set(["image", "button", "columns"]);

// A block selected whole, as a click on its grip selects it (lib/editor-block-handle.js): a small bar above its left
// edge to duplicate it or delete it.
export default function MenuBlock({ editor }) {
	const menuRef = useRef(null);
	const pos = useEditorState({
		editor,
		selector: ({ editor: current }) => {
			const { selection } = current.state;
			if (!current.isEditable || !current.isFocused || !(selection instanceof NodeSelection)) return null;
			return OWN_TOOLBARS.has(selection.node.type.name) ? null : selection.from;
		},
	});
	const container = editor.isEditorContentInitialized ? editor.view.dom.parentElement : null;

	useLayoutEffect(() => {
		const menu = menuRef.current;
		if (!menu || pos === null) return;
		const element = editor.view.nodeDOM(pos);
		if (!(element instanceof HTMLElement)) return;
		const parent = menu.offsetParent?.getBoundingClientRect();
		const block = element.getBoundingClientRect();
		if (!parent) return;
		menu.style.transform = `translate(${Math.round(block.left - parent.left)}px, ${Math.round(block.top - parent.top - menu.offsetHeight - 6)}px)`;
	}, [editor, pos]);

	if (!container || pos === null) return null;

	return createPortal(
		<div
			ref={menuRef}
			onMouseDown={(event) => event.preventDefault()}
			role="toolbar"
			aria-label="Block"
			className="absolute top-0 left-0 z-30 flex items-center gap-0.5 rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg animate-in duration-150 fade-in-0"
		>
			<ButtonFormat label="Duplicate (⌘D)" onClick={() => editor.chain().focus().duplicateBlock(pos).run()}>
				<Copy />
			</ButtonFormat>
			<ButtonFormat label="Delete" onClick={() => deleteBlock(editor, pos)}>
				<Trash2 />
			</ButtonFormat>
		</div>,
		container
	);
}
