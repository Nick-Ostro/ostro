"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { dismissPlanBar } from "@/app/welcome/actions";
import { Button } from "@/components/ui/button";

const CloseContext = createContext(() => {});

// The layout doesn't render again on navigation, so the path is read here: billing and its cancel page already show the
// plan and what to do with it. Closing hides the bar at once; the account keeps it closed (dismissPlanBar).
export default function ShellBannerPlan({ children }) {
	const pathname = usePathname() ?? "";
	const [isClosed, setIsClosed] = useState(false);
	if (isClosed || pathname === "/billing" || pathname.startsWith("/billing/")) return null;

	function close() {
		setIsClosed(true);
		dismissPlanBar().catch(() => {});
	}

	return <CloseContext value={close}>{children}</CloseContext>;
}

export function ButtonClosePlanBar() {
	const close = useContext(CloseContext);
	return (
		<Button
			variant="ghost"
			size="icon-sm"
			onClick={close}
			aria-label="Close"
			title="Close"
			className="absolute right-2 text-background/70 hover:bg-background/10 hover:text-background sm:right-3"
		>
			<X />
		</Button>
	);
}
