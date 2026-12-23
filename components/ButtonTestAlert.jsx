"use client";

import { useActionState } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { sendTestAlertAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

// Emails the admins' alert addresses, and says which ones it went to.
export default function ButtonTestAlert() {
	const [result, sendAction, isSending] = useActionState(sendTestAlertAction, null);

	return (
		<form action={sendAction} className="flex items-center gap-3">
			{result && (
				<p role="status" className={result.error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
					{result.error ?? `Sent to ${result.sentTo.join(", ")}`}
				</p>
			)}
			<Button type="submit" variant="outline" size="sm" disabled={isSending}>
				{isSending ? <Loader2 className="animate-spin" /> : <BellRing />}
				Send a test alert
			</Button>
		</form>
	);
}
