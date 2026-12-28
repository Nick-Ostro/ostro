import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

// The sign-in page signs new people up too: on ostro.email, proxy.js sends it on to the app's host.
export const SIGNUP_PATH = "/signin";

// The landing page's call to action, on its dark bands.
export default function ButtonGetStarted({ className }) {
	return (
		<a
			href={SIGNUP_PATH}
			className={cn(
				"group inline-flex h-12 items-center gap-2 rounded-lg bg-white px-6 text-[15px] font-medium text-[#0B1A28] shadow-[0_8px_30px_-8px_rgb(196_71_31/0.6)] transition-colors duration-150 hover:bg-[#F1F4F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
				className
			)}
		>
			Get started for free
			<ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
		</a>
	);
}
