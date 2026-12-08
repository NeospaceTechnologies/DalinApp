import { format, parseISO } from "date-fns";
import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AvatarForm } from "@/components/app/avatar-form";
import { InviteCard } from "@/components/app/invite-card";
import { PushSettings } from "@/components/app/push-settings";
import { CoupleForm, DeleteAccountForm, ProfileForm } from "@/components/app/settings-forms";
import { formatCode, requireCouple } from "@/lib/auth";
import { avatarSources } from "@/lib/images";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { profile, couple } = await requireCouple("/app/settings");
  const partner = couple.members.find((m) => m.id !== profile.id);
  const invite =
    couple.invite && parseISO(couple.invite.expiresAt) > new Date() ? couple.invite : null;

  return (
    <div className="mx-auto flex max-w-160 flex-col gap-10">
      <h1 className="text-title">Settings</h1>

      <section aria-labelledby="me" className="flex flex-col gap-4">
        <h2 id="me" className="text-section">
          You
        </h2>
        <p className="-mt-2 text-label text-muted">Signed in as {profile.email}</p>
        <AvatarForm name={profile.displayName} image={avatarSources(profile.avatarPath)} />
        <ProfileForm
          displayName={profile.displayName}
          faith={profile.faith}
          country={profile.country}
          marketing={profile.marketingOptIn}
        />
        <Link href="/reset-password" className="self-start text-label font-medium">
          Change password
        </Link>
      </section>

      <PushSettings />

      <section aria-labelledby="us" className="flex flex-col gap-4">
        <h2 id="us" className="text-section">
          The two of you
        </h2>
        <CoupleForm
          name={couple.name}
          stage={couple.stage}
          anniversary={couple.anniversary}
          timeZone={couple.timeZone}
          currency={couple.currency}
          readOnly={couple.access === "locked"}
        />
        {partner ? (
          <p className="text-ink-soft">
            Shared with <strong className="font-semibold">{partner.displayName}</strong>.
          </p>
        ) : (
          <InviteCard
            code={invite ? formatCode(invite.code) : null}
            link={invite ? `${siteUrl()}/join/${invite.code}` : null}
            expiresLabel={
              invite
                ? `This invite works until ${format(parseISO(invite.expiresAt), "d MMMM")}.`
                : null
            }
          />
        )}
      </section>

      <section aria-labelledby="data" className="flex flex-col gap-3">
        <h2 id="data" className="text-section">
          Your data
        </h2>
        <p className="text-ink-soft">
          Your diary, photos and notes are private to the two of you and are never used for
          marketing. See the <Link href="/privacy">privacy policy</Link>.
        </p>
        <a
          href="/app/settings/export"
          className="inline-flex min-h-11 items-center gap-2 self-start text-label font-medium"
        >
          <Download aria-hidden className="size-4" strokeWidth={1.8} />
          Download everything we have (JSON)
        </a>
        <DeleteAccountForm alone={!partner} />
      </section>
    </div>
  );
}
