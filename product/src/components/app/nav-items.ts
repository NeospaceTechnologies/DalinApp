import {
  Baby,
  BookOpen,
  Calendar,
  CalendarHeart,
  CreditCard,
  FilePen,
  Gem,
  HandCoins,
  HeartHandshake,
  House,
  Image as ImageIcon,
  Library,
  ListChecks,
  MessagesSquare,
  NotebookPen,
  Settings,
  Sparkles,
  Stars,
  BookHeart,
  Wine,
  type LucideIcon,
} from "lucide-react";
import type { Stage } from "@/lib/constants";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

export const NEW_ENTRY_HREF = "/app/entries/new";

/** Bottom tabs on phones: Home · Timeline · (+) · Photos · More. */
export const TAB_ITEMS: NavItem[] = [
  { href: "/app", label: "Home", icon: House },
  { href: "/app/timeline", label: "Timeline", icon: BookOpen },
  { href: "/app/photos", label: "Photos", icon: ImageIcon },
];

/**
 * Everything else, grouped, for the "More" sheet (phones) and menu (desktop).
 * The wedding planner is for dating couples; married couples get their own set.
 * A null stage (still loading) shows the shared items only.
 */
export function moreGroups(stage: Stage | null): NavGroup[] {
  const together: NavItem[] = [
    { href: "/app/calendar", label: "Calendar", icon: Calendar },
    { href: "/app/story", label: "Our story", icon: Stars },
    { href: "/app/conversations", label: "Big conversations", icon: MessagesSquare },
    { href: "/app/dates", label: "Date ideas", icon: Wine },
    { href: "/app/days", label: "Birthdays & anniversaries", icon: CalendarHeart },
    { href: "/app/books", label: "Bookshelf", icon: Library },
  ];
  const plan: NavItem[] =
    stage === "dating"
      ? [{ href: "/app/wedding", label: "Wedding planner", icon: Gem }]
      : stage === "married"
        ? [
            { href: "/app/vision", label: "Vision board", icon: Sparkles },
            { href: "/app/work", label: "Planner", icon: ListChecks },
            { href: "/app/children", label: "Children", icon: Baby },
            { href: "/app/checkin", label: "Monthly check-in", icon: HeartHandshake },
            { href: "/app/journal", label: "Gratitude & prayer", icon: NotebookPen },
            { href: "/app/money", label: "Money", icon: HandCoins },
            { href: "/app/year", label: "Our year", icon: BookHeart },
          ]
        : [];
  const account: NavItem[] = [
    { href: "/app/drafts", label: "Drafts", icon: FilePen },
    { href: "/app/plan", label: "Plan & billing", icon: CreditCard },
    { href: "/app/settings", label: "Settings", icon: Settings },
  ];
  return [
    ...(plan.length ? [{ label: stage === "dating" ? "Wedding" : "Family", items: plan }] : []),
    { label: "Together", items: together },
    { label: "Account", items: account },
  ];
}

export function moreItems(stage: Stage | null) {
  return moreGroups(stage).flatMap((g) => g.items);
}

/** `pathname` is null while it is still streaming in (dynamic routes). */
export function isActive(pathname: string | null, href: string) {
  if (pathname === null) return false;
  return href === "/app" ? pathname === "/app" : pathname.startsWith(href);
}

/** Editor pages, where the save bar replaces the tab bar. */
export function isEditorPath(pathname: string | null) {
  return pathname !== null && /^\/app\/entries\/(new|[^/]+\/edit)$/.test(pathname);
}
