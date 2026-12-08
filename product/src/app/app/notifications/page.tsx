import type { Metadata } from "next";
import Link from "next/link";
import { NotificationList } from "@/components/app/notification-list";
import { listNotifications } from "@/lib/queries/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const { notifications, setupNeeded } = await listNotifications(); // checks membership
  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-title">Notifications</h1>
        <p className="text-muted">
          What&rsquo;s new from each other. To get these on your phone too, turn them on in{" "}
          <Link href="/app/settings#notifications">Settings</Link>.
        </p>
      </div>
      {setupNeeded ? (
        <p className="rounded-xl bg-linen px-4 py-3 text-ink-soft">
          Notifications aren&rsquo;t available right now. Please try again later.
        </p>
      ) : (
        <NotificationList notifications={notifications} now={new Date().toISOString()} />
      )}
    </div>
  );
}
