import {
  BookOpen,
  Calendar,
  FilePen,
  House,
  Image as ImageIcon,
  Library,
  ListChecks,
  PenLine,
  Settings,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NEW_ENTRY_HREF = "/admin/entries/new";

/** Bottom tabs on phones: Home · Timeline · (+) · Photos · More. */
export const TAB_ITEMS: NavItem[] = [
  { href: "/admin", label: "Home", icon: House },
  { href: "/admin/timeline", label: "Timeline", icon: BookOpen },
  { href: "/admin/photos", label: "Photos", icon: ImageIcon },
];

/** Inside the "More" sheet on phones. */
export const MORE_ITEMS: NavItem[] = [
  { href: "/admin/work", label: "Work", icon: ListChecks },
  { href: "/admin/calendar", label: "Calendar", icon: Calendar },
  { href: "/admin/books", label: "Bookshelf", icon: Library },
  { href: "/admin/vision", label: "Vision board", icon: Sparkles },
  { href: "/admin/drafts", label: "Drafts", icon: FilePen },
  { href: "/admin/about", label: "About Us editor", icon: PenLine },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

/** `pathname` is null while it is still streaming in (dynamic routes). */
export function isActive(pathname: string | null, href: string) {
  if (pathname === null) return false;
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

/** Editor pages (entries, About), where the save bar replaces the tab bar. */
export function isEditorPath(pathname: string | null) {
  return (
    pathname !== null &&
    (/^\/admin\/entries\/(new|[^/]+\/edit)$/.test(pathname) || pathname === "/admin/about")
  );
}
