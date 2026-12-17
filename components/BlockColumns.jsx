"use client";

import { useRef } from "react";
import { createPortal } from "react-dom";
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import { Copy, Trash2, Ungroup } from "lucide-react";
import { ButtonFormat } from "@/components/MenuFormat";
import { COLUMN_LAYOUTS, COLUMN_LAYOUT_LABELS, readColumnLayout } from "@/lib/columns";
import { Columns, changeColumnsLayout, removeColumns } from "@/lib/editor-columns";
import { duplicateBlockAt } from "@/lib/editor-duplicate";
import { deleteBlock } from "@/lib/editor-undo-delete";
import { useIsInside, useToolbarPlace } from "@/lib/use-block-toolbar";

// Columns (lib/columns.js) with a toolbar above them while the cursor is in them: their layout, and a way to put their
// blocks back one after another.
export default function BlockColumns({ node, editor, getPos }) {
	const toolbar = useRef(null);
	const isActive = useIsInside(editor, getPos, node, toolbar, noop, WHOLE);
	const place = useToolbarPlace(editor, getPos, isActive, node);
	const layout = readColumnLayout(node.attrs.layout);
	const current = node.childCount === COLUMN_LAYOUTS[layout].length ? layout : node.childCount === 3 ? "1-1-1" : "1-1";

	function run(change) {
		const pos = getPos();
		if (typeof pos !== "number") return;
		const tr = change(editor.state, pos);
		if (!tr) return;
		// A new layout keeps the columns selected, and their bar open.
		if (tr.doc.nodeAt(pos)?.type.name === "columns" && !(tr.selection instanceof NodeSelection)) tr.setSelection(NodeSelection.create(tr.doc, pos));
		editor.view.dispatch(tr);
		editor.view.focus();
	}

	return (
		<NodeViewWrapper data-columns="" data-layout={layout === "1-1" ? undefined : layout} className="relative">
			{isActive &&
				editor.isEditable &&
				place &&
				createPortal(
					<div
						ref={toolbar}
						style={{ left: place.left, top: place.top }}
						contentEditable={false}
						onMouseDown={(event) => event.preventDefault()}
						className="absolute z-30 flex -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-lg"
						role="toolbar"
						aria-label="Columns"
					>
						{Object.entries(COLUMN_LAYOUTS).map(([name, shares]) => (
							<ButtonFormat key={name} label={COLUMN_LAYOUT_LABELS[name]} isActive={current === name} onClick={() => run((state, pos) => changeColumnsLayout(state, pos, name))}>
								<IconColumns shares={shares} />
							</ButtonFormat>
						))}
						<span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />
						<ButtonFormat label="Duplicate columns (⌘D)" onClick={() => run((state, pos) => duplicateBlockAt(state, pos))}>
							<Copy />
						</ButtonFormat>
						<ButtonFormat label="Remove the columns, keep their content" onClick={() => run(removeColumns)}>
							<Ungroup />
						</ButtonFormat>
						<ButtonFormat
							label="Delete columns"
							onClick={() => {
								const pos = getPos();
								if (typeof pos === "number") deleteBlock(editor, pos);
							}}
						>
							<Trash2 />
						</ButtonFormat>
					</div>,
					place.container
				)}
			<NodeViewContent />
		</NodeViewWrapper>
	);
}

function noop() {}

// The bar shows for the columns selected by their grip, not while writing in them.
const WHOLE = { isWhole: true };

// The layout's columns as rounded bars as wide as their shares, in a 24 by 24 box like Lucide's icons.
function IconColumns({ shares }) {
	const total = shares.reduce((sum, share) => sum + share, 0);
	const gap = 3;
	const room = 20 - gap * (shares.length - 1);
	const widths = shares.map((share) => (room * share) / total);
	const starts = widths.map((_, index) => 2 + widths.slice(0, index).reduce((sum, width) => sum + width + gap, 0));
	return (
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
			{widths.map((width, index) => (
				<rect key={index} x={starts[index]} y="4" width={width} height="16" rx="1.5" />
			))}
		</svg>
	);
}

export const ColumnsBlock = Columns.extend({
	addNodeView() {
		return ReactNodeViewRenderer(BlockColumns);
	},
});
