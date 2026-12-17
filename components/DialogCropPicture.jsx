"use client";

import { useState } from "react";
import ReactCrop, { centerCrop, makeAspectCrop } from "react-image-crop";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CROP_SHAPES, cropPicture, toPixelArea } from "@/lib/crop-picture";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

// The crop a picture opens with: most of it, in the middle.
const START = { unit: "%", x: 5, y: 5, width: 90, height: 90 };

// Crops one of the issue's pictures from its toolbar (components/MenuImage.jsx): a box with handles on its corners and
// sides, any shape, or one a shape's button locks it to. The part kept is drawn from the picture's full size and
// uploaded as a new image. picture: { src } while it's open, else null. onCropped({ url, width, height }) gets the new
// image and its size in pixels.
export default function DialogCropPicture({ picture, onClose, onCropped }) {
	const [shape, setShape] = useState("free");
	const [crop, setCrop] = useState(START);
	const [natural, setNatural] = useState(null);
	const [isSaving, setIsSaving] = useState(false);
	const aspect = getAspect(shape, natural);

	function reset() {
		setShape("free");
		setCrop(START);
		setNatural(null);
	}

	function changeOpen(open) {
		if (open || isSaving) return;
		reset();
		onClose();
	}

	function pickShape(value) {
		setShape(value);
		const next = getAspect(value, natural);
		if (!next || !natural) return;
		setCrop(centerCrop(makeAspectCrop({ unit: "%", width: 90 }, next, natural.width, natural.height), natural.width, natural.height));
	}

	async function save() {
		if (!natural || !crop.width || !crop.height) return;
		setIsSaving(true);
		try {
			const cropped = await cropPicture(picture.src, toPixelArea(crop, natural));
			onCropped(cropped);
			reset();
			onClose();
		} catch (error) {
			toast.error(error.message);
		} finally {
			setIsSaving(false);
		}
	}

	return (
		<Dialog open={Boolean(picture)} onOpenChange={changeOpen}>
			<DialogContent className="sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>Crop image</DialogTitle>
				</DialogHeader>
				<div className="grid max-h-[60vh] place-items-center overflow-hidden rounded-lg bg-muted p-2">
					{picture && (
						<ReactCrop crop={crop} aspect={aspect ?? undefined} keepSelection ruleOfThirds minWidth={16} minHeight={16} onChange={(_, percent) => setCrop(percent)}>
							{/* eslint-disable-next-line @next/next/no-img-element -- the picture is drawn as it is, to crop its own pixels */}
							<img
								src={picture.src}
								alt=""
								crossOrigin="anonymous"
								onLoad={(event) => setNatural({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
								className="max-h-[56vh] w-auto"
							/>
						</ReactCrop>
					)}
				</div>
				<div className="flex flex-wrap items-center gap-0.5 self-start rounded-lg bg-muted p-0.5" role="group" aria-label="Shape">
					{CROP_SHAPES.map(({ value, label }) => (
						<button
							key={value}
							type="button"
							aria-pressed={shape === value}
							onClick={() => pickShape(value)}
							className={cn(
								"h-7 rounded-md px-2.5 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground",
								shape === value && "bg-background text-foreground shadow-sm"
							)}
						>
							{label}
						</button>
					))}
				</div>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline" disabled={isSaving}>
							Cancel
						</Button>
					</DialogClose>
					<Button onClick={save} disabled={!natural || !crop.width || isSaving} className="min-w-20">
						{isSaving ? <Loader2 className="animate-spin" /> : "Crop"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// The shape's width over its height: Original's is the picture's own, Free has none.
function getAspect(shape, natural) {
	if (shape === "original") return natural ? natural.width / natural.height : null;
	return CROP_SHAPES.find(({ value }) => value === shape)?.aspect ?? null;
}
