import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { FOUNDATION_ENABLED } from "@/lib/foundation";

/** The foundation is switched off: every page under /foundation is a 404. */
export default function FoundationLayout({ children }: { children: ReactNode }) {
  if (!FOUNDATION_ENABLED) notFound();
  return children;
}
