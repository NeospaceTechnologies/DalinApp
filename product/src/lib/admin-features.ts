/**
 * The features counted in the admin reports, keyed as private.feature_items
 * (migration 0007) names them. `plan` decides which couples count as able to use it.
 * Daily words and Our year aren't stored, so they can't be counted.
 */
export type FeaturePlan = "all" | "dating" | "married";
export type AdminFeature = { key: string; label: string; unit: string; plan: FeaturePlan };

export const ADMIN_FEATURES: AdminFeature[] = [
  { key: "entries", label: "Diary", unit: "entries", plan: "all" },
  { key: "photos", label: "Photos", unit: "photos", plan: "all" },
  { key: "comments", label: "Comments", unit: "comments", plan: "all" },
  { key: "notes", label: "Love notes", unit: "notes", plan: "all" },
  { key: "drafts", label: "Drafts", unit: "unsent drafts", plan: "all" },
  { key: "milestones", label: "Our story", unit: "milestones", plan: "all" },
  { key: "conversations", label: "Big conversations", unit: "answers", plan: "all" },
  { key: "date_ideas", label: "Date ideas", unit: "ideas", plan: "all" },
  { key: "important_dates", label: "Birthdays & anniversaries", unit: "dates", plan: "all" },
  { key: "books", label: "Bookshelf", unit: "books", plan: "all" },
  { key: "book_notes", label: "Reading notes", unit: "notes", plan: "all" },
  { key: "push_devices", label: "Phone notifications", unit: "phones", plan: "all" },
  { key: "weddings", label: "Wedding planner", unit: "weddings", plan: "dating" },
  { key: "wedding_guests", label: "Wedding guests", unit: "guests", plan: "dating" },
  { key: "wedding_rsvps", label: "RSVPs", unit: "replies", plan: "dating" },
  { key: "wedding_checkins", label: "Door check-in", unit: "guests checked in", plan: "dating" },
  { key: "wedding_budget", label: "Wedding budget", unit: "items", plan: "dating" },
  {
    key: "wedding_tasks",
    label: "Wedding checklist",
    unit: "items (with starter list)",
    plan: "dating",
  },
  { key: "wedding_gifts", label: "Gifts", unit: "gifts", plan: "dating" },
  { key: "visions", label: "Vision board", unit: "visions", plan: "married" },
  { key: "tasks", label: "Planner", unit: "tasks", plan: "married" },
  { key: "children", label: "Children", unit: "children", plan: "married" },
  { key: "child_moments", label: "Children's moments & letters", unit: "items", plan: "married" },
  { key: "journal", label: "Gratitude & prayer", unit: "entries", plan: "married" },
  { key: "checkins", label: "Monthly check-in", unit: "check-ins", plan: "married" },
  { key: "money", label: "Money", unit: "plan items", plan: "married" },
];

export const PLAN_GROUP_LABELS: Record<FeaturePlan, string> = {
  all: "Both plans",
  dating: "Dating plan",
  married: "Married plan",
};

export const ACCESS_LABELS: Record<string, string> = {
  trial: "On trial",
  active: "Active",
  comp: "Free access",
  locked: "Read-only",
};

export const AUDIT_LABELS: Record<string, string> = {
  extend_trial: "Extended trial",
  grant_access: "Gave free access",
  end_access: "Ended free access",
  delete_couple: "Deleted couple",
  delete_person: "Deleted account",
  add_admin: "Added admin",
  change_admin: "Changed admin role",
  remove_admin: "Removed admin",
  export: "Exported",
};
