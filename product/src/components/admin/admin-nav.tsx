"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AdminRole } from "@/lib/admin";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Overview", superOnly: false },
  { href: "/admin/features", label: "Features", superOnly: false },
  { href: "/admin/couples", label: "Couples", superOnly: false },
  { href: "/admin/people", label: "People", superOnly: false },
  { href: "/admin/team", label: "Team", superOnly: true },
  { href: "/admin/audit", label: "Audit log", superOnly: true },
];

/** Tabs across the top; scrolls sideways on phones. */
export function AdminNav({ role }: { role: AdminRole }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="-mx-5 overflow-x-auto px-5">
      <ul className="flex gap-1">
        {LINKS.filter((l) => role === "super" || !l.superOnly).map((l) => {
          const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center rounded-xl px-3 text-label font-medium whitespace-nowrap no-underline",
                  active ? "bg-linen text-accent-dark" : "text-ink hover:bg-linen",
                )}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
