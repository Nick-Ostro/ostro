import { useEffect, useLayoutEffect, useState } from "react";
import { NodeSelection } from "@tiptap/pm/state";

// A toolbar above a block with others in it (components/BlockCallout.jsx, components/BlockColumns.jsx), shown while
// the cursor is in the block.

// Whether the cursor or a selected block is in the block, as the selection moves, or the toolbar's own field has focus.
// onLeave runs when it's neither. Selected text has the text's toolbar, which this one would cover: it hides then. With
// isWhole, only the block itself selected counts, as a click on its grip selects it (lib/editor-block-handle.js).
export function useIsInside(editor, getPos, node, toolbar, onLeave, { isWhole = false } = {}) {
	const [isInside, setIsInside] = useState(false);
	useEffect(() => {
		function check() {
			const pos = getPos();
			const { from, to } = editor.state.selection;
			const { selection } = editor.state;
			const isOnToolbar = Boolean(toolbar.current?.contains(document.activeElement));
			const isFocused = editor.isFocused || isOnToolbar;
			const isSelected = selection instanceof NodeSelection && selection.from === pos;
			const isTextSelected = !selection.empty && !(selection instanceof NodeSelection);
			const inside =
				typeof pos === "number" &&
				isFocused &&
				(isWhole ? isSelected : from > pos && to < pos + node.nodeSize && (!isTextSelected || isOnToolbar));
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
	}, [editor, getPos, node, toolbar, onLeave, isWhole]);
	return isInside;
}

// Above the block's middle, in the editor's parent, which holds the other toolbars and the blocks' grip: in the block,
// it would take a box's own colors.
export function useToolbarPlace(editor, getPos, isActive, node) {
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
