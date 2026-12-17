"use client";

import { useEditorState } from "@tiptap/react";
import { Redo2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";

// Undo and redo for the issue's editor (components/EditorRich.jsx), in the campaign's top bar: each one off while
// there's nothing to undo or redo. ⌘Z and ⇧⌘Z do the same in the editor.
export default function ButtonsHistory({ editor }) {
	const history = useEditorState({
		editor,
		selector: ({ editor: current }) => ({
			canUndo: Boolean(current && !current.isDestroyed && current.can().undo()),
			canRedo: Boolean(current && !current.isDestroyed && current.can().redo()),
		}),
	});

	return (
		<div className="flex items-center" role="group" aria-label="History">
			<Button
				variant="ghost"
				size="icon"
				aria-label="Undo"
				title="Undo"
				disabled={!history?.canUndo}
				onClick={() => editor.chain().focus().undo().run()}
			>
				<Undo2 />
			</Button>
			<Button
				variant="ghost"
				size="icon"
				aria-label="Redo"
				title="Redo"
				disabled={!history?.canRedo}
				onClick={() => editor.chain().focus().redo().run()}
			>
				<Redo2 />
			</Button>
		</div>
	);
}
