"use client";

import { useState } from "react";
import Cropper from "react-easy-crop";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CROP_SHAPES, cropPicture } from "@/lib/crop-picture";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

// Crops one of the issue's pictures from its toolbar (components/MenuImage.jsx): the part kept is drawn from the
// picture's full size and uploaded as a new image. picture: { src } while it's open, else null. onCropped({ url, width,
// height }) gets the new image and its size in pixels.
export default function DialogCropPicture({ picture, onClose, onCropped }) {
	const [shape, setShape] = useState("original");
	const [crop, setCrop] = useState({ x: 0, y: 0 });
	const [zoom, setZoom] = useState(1);
	const [area, setArea] = useState(null);
	const [natural, setNatural] = useState(null);
	const [isSaving, setIsSaving] = useState(false);
	const chosen = CROP_SHAPES.find(({ value }) => value === shape);
	const aspect = chosen.aspect ?? (natural ? natural.width / natural.height : 4 / 3);

	function reset() {
		setShape("original");
		setCrop({ x: 0, y: 0 });
		setZoom(1);
		setArea(null);
		setNatural(null);
	}

	function changeOpen(open) {
		if (open || isSaving) return;
		reset();
		onClose();
	}

	async function save() {
		if (!area) return;
		setIsSaving(true);
		try {
			const cropped = await cropPicture(picture.src, area);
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
				<div className="relative h-80 overflow-hidden rounded-lg bg-muted">
					{picture && (
						<Cropper
							image={picture.src}
							crop={crop}
							zoom={zoom}
							aspect={aspect}
							onCropChange={setCrop}
							onZoomChange={setZoom}
							onCropComplete={(_, pixels) => setArea(pixels)}
							onMediaLoaded={({ naturalWidth, naturalHeight }) => setNatural({ width: naturalWidth, height: naturalHeight })}
							mediaProps={{ crossOrigin: "anonymous" }}
						/>
					)}
				</div>
				<div className="flex flex-wrap items-center gap-3">
					<div className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5" role="group" aria-label="Shape">
						{CROP_SHAPES.map(({ value, label }) => (
							<button
								key={value}
								type="button"
								aria-pressed={shape === value}
								onClick={() => setShape(value)}
								className={cn(
									"h-7 rounded-md px-2.5 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground",
									shape === value && "bg-background text-foreground shadow-sm"
								)}
							>
								{label}
							</button>
						))}
					</div>
					<label className="flex min-w-40 flex-1 items-center gap-2 text-xs text-muted-foreground">
						Zoom
						<input
							type="range"
							min={1}
							max={4}
							step={0.01}
							value={zoom}
							onChange={(event) => setZoom(Number(event.target.value))}
							className="flex-1 accent-foreground"
						/>
					</label>
				</div>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline" disabled={isSaving}>
							Cancel
						</Button>
					</DialogClose>
					<Button onClick={save} disabled={!area || isSaving} className="min-w-20">
						{isSaving ? <Loader2 className="animate-spin" /> : "Crop"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
