import { notFound } from "next/navigation";
import { ListChecks } from "lucide-react";
import ButtonCopy from "@/components/ButtonCopy";
import HeaderPage from "@/components/HeaderPage";
import StateEmpty from "@/components/StateEmpty";
import { requireAdmin } from "@/lib/auth";
import { isCloud } from "@/lib/config";
import { formatDateTime, formatNumber } from "@/lib/format";
import { siteExtensions } from "@/lib/site-extensions";
import { listWaitlist } from "@/lib/waitlist";

export const metadata = { title: "Waitlist" };

// Who joined the landing page's waitlist, newest first.
export default async function WaitlistPage() {
	await requireAdmin();
	if (!isCloud() || !siteExtensions.landingPath) notFound();
	const { entries, total } = await listWaitlist();

	return (
		<>
			<HeaderPage
				title="Waitlist"
				backHref="/admin"
				meta={<span className="text-sm text-muted-foreground tabular-nums">{formatNumber(total)}</span>}
			>
				{entries.length > 0 && <ButtonCopy value={entries.map(({ email }) => email).join("\n")} label="Copy addresses" hasLabel />}
			</HeaderPage>
			{entries.length > 0 ? (
				<ul className="divide-y divide-border/60 overflow-hidden rounded-xl bg-card shadow-border animate-enter">
					{entries.map(({ _id, email, createdAt }) => (
						<li key={String(_id)} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
							<span className="min-w-0 truncate">{email}</span>
							<span className="shrink-0 text-muted-foreground tabular-nums">{formatDateTime(createdAt)}</span>
						</li>
					))}
				</ul>
			) : (
				<StateEmpty icon={ListChecks} title="Nobody on the waitlist yet" />
			)}
		</>
	);
}
