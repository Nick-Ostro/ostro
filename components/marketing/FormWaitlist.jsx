"use client";

import { useActionState } from "react";
import { Check, Loader2 } from "lucide-react";
import { joinWaitlist } from "@/app/(site)/landing/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// The landing page's waitlist: an email and a button, then a thank-you in their place.
export default function FormWaitlist({ isOnDark = false, className }) {
	const [state, joinAction, isJoining] = useActionState(joinWaitlist, null);

	if (state?.joined) {
		return (
			<p role="status" className={cn("flex items-center gap-2 text-[15px] font-medium", className)}>
				<Check className={cn("size-4 shrink-0", isOnDark ? "text-emerald-300" : "text-emerald-600 dark:text-emerald-400")} />
				You’re on the list. We’ll email {state.joined} when it’s your turn.
			</p>
		);
	}

	return (
		<form action={joinAction} className={cn("flex w-full max-w-md flex-col gap-2", className)}>
			<div className="flex flex-col gap-2 sm:flex-row">
				<Input
					type="email"
					name="email"
					required
					autoComplete="email"
					placeholder="you@company.com"
					aria-label="Email"
					defaultValue={state?.value}
					key={state?.value}
					className={cn("h-11 text-[15px]", isOnDark ? "border-transparent bg-white text-[#12293D] placeholder:text-[#12293D]/50" : "bg-card")}
				/>
				<Button
					type="submit"
					size="lg"
					disabled={isJoining}
					className={cn("h-11 shrink-0", isOnDark && "bg-[#C4471F] text-white hover:bg-[#C4471F]/90")}
				>
					{isJoining && <Loader2 className="animate-spin" />}
					Join the waitlist
				</Button>
			</div>
			{state?.error && <p className={cn("text-sm", isOnDark ? "text-[#F3B9A6]" : "text-destructive")}>{state.error}</p>}
		</form>
	);
}
