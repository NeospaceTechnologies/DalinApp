import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { FOUNDATION_ENABLED } from "@/lib/foundation";

/** The foundation is switched off: its admin pages are a 404 (applications are kept). */
export default function FoundationAdminLayout({ children }: { children: ReactNode }) {
  if (!FOUNDATION_ENABLED) notFound();
  return children;
}
