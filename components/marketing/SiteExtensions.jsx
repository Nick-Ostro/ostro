// Ostro's marketing additions to shared pages: the open source's nulls, with Ostro's own where it has one.
export * from "../SiteExtensions.jsx";

// Beside sign-in, on large screens: what Ostro is, over a gradient that stands in for a picture of the app.
export function SigninAside() {
	return (
		<div className="flex h-full flex-col pt-[12vh] pl-12 xl:pl-16">
			<div className="max-w-lg pr-12">
				<h2 className="font-display text-[2.25rem] leading-[1.1] font-[480] tracking-[-0.03em] text-balance">
					Send newsletters people actually read
				</h2>
				<p className="mt-4 text-[15px] leading-6 text-pretty text-muted-foreground">
					A drag-and-drop editor, a website for every issue and a list that cleans itself, so your emails keep landing in the inbox.
				</p>
			</div>
			<div className="relative mt-12 min-h-80 flex-1 overflow-hidden rounded-tl-2xl bg-[#0B1A28] shadow-border">
				<div className="absolute -bottom-1/3 left-1/4 size-[40rem] rounded-full bg-[radial-gradient(closest-side,rgb(196_71_31/0.7),transparent)] blur-2xl" />
				<div className="absolute -top-1/4 -right-1/4 size-[32rem] rounded-full bg-[radial-gradient(closest-side,rgb(201_212_223/0.22),transparent)] blur-2xl" />
			</div>
		</div>
	);
}
