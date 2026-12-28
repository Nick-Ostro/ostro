import { notFound } from "next/navigation";
import { PROSE } from "@/components/ArticleHelp";
import { isCloud } from "@/lib/config";
import { cn } from "@/lib/utils";

export const LEGAL_UPDATED = "28 December 2026";
export const LEGAL_CONTACT = "hello@ostro.email";

// Ostro's terms and privacy policy: a self-hosted server has its own, so they're not found there.
export default function ArticleLegal({ title, summary, children }) {
	if (!isCloud()) notFound();

	return (
		<div className="mx-auto max-w-(--site-width) px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
			<article className="mx-auto max-w-2xl">
				<header className="mb-10 animate-enter">
					<h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
					<p className="mt-4 text-[17px] leading-8 text-pretty text-muted-foreground">{summary}</p>
					<p className="mt-3 text-sm text-muted-foreground">Last updated {LEGAL_UPDATED}</p>
				</header>
				<div style={{ "--stagger": 1 }} className={cn(PROSE, "animate-enter")}>
					{children}
				</div>
			</article>
		</div>
	);
}
