import { ArrowLeft, Calendar, MapPin, Pencil, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comments } from "@/components/app/comments";
import { PhotoGrid, ViewablePhoto } from "@/components/ui/photo-grid";
import { RichText } from "@/components/rich-text/rich-text";
import { buttonClasses } from "@/components/ui/button";
import { Tag } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { categoryLabel, formatEntryDate, moodInfo } from "@/lib/format";
import { requireMember } from "@/lib/auth";
import { getComments } from "@/lib/queries/comments";
import { getTargetDrafts } from "@/lib/queries/drafts";
import { getEntry } from "@/lib/queries/entries";
import { isEmptyDoc } from "@/components/rich-text/rich-text";

export const metadata: Metadata = { title: "Entry" };

/** Read view of one entry. */
export default async function EntryPage({ params }: PageProps<"/app/entries/[id]">) {
  const { id } = await params;
  const entry = await getEntry(id); // checks membership
  if (!entry) notFound();
  const [me, { comments, setupNeeded }, drafts] = await Promise.all([
    requireMember(),
    getComments(entry.id),
    getTargetDrafts("comment", [entry.id]),
  ]);
  const commentDraft = drafts.get(entry.id);

  const mood = moodInfo(entry.mood);
  const cover = entry.photos.find((p) => p.id === entry.coverPhotoId) ?? entry.photos[0];

  return (
    <article className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/app"
          className="-ml-3 inline-flex min-h-11 items-center gap-1 rounded-xl px-3 text-[0.9375rem] font-medium no-underline"
        >
          <ArrowLeft aria-hidden className="size-4" strokeWidth={1.8} />
          Diary
        </Link>
        <Link
          href={`/app/entries/${entry.id}/edit`}
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          <Pencil aria-hidden className="size-4" strokeWidth={1.8} />
          Edit
        </Link>
      </div>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Tag>{categoryLabel(entry.category)}</Tag>
        </div>
        <h1 className="text-title md:text-title-lg">{entry.title}</h1>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted">
          <span className="flex items-center gap-1.5">
            <Calendar aria-hidden className="size-3.5" strokeWidth={1.8} />
            <time dateTime={entry.entryDate}>{formatEntryDate(entry.entryDate)}</time>
          </span>
          {entry.location && (
            <span className="flex items-center gap-1.5">
              <MapPin aria-hidden className="size-3.5" strokeWidth={1.8} />
              {entry.location}
            </span>
          )}
          {mood && (
            <span className="flex items-center gap-1.5">
              <span aria-hidden>{mood.emoji}</span>
              {mood.label}
            </span>
          )}
          {entry.authorName && (
            <span className="flex items-center gap-1.5">
              <UserRound aria-hidden className="size-3.5" strokeWidth={1.8} />
              {entry.authorName}
            </span>
          )}
        </div>
      </header>

      {cover && (
        <ViewablePhoto
          photos={entry.photos}
          index={entry.photos.indexOf(cover)}
          priority
          sizes="(min-width: 768px) 720px, 100vw"
          className="-mx-5 h-75 w-auto bg-tone-2 md:mx-0 md:h-105 md:rounded-xl"
        />
      )}

      {isEmptyDoc(entry.body) ? (
        <EmptyState
          title="Nothing written yet"
          description="Add the story of the day when you're ready."
        />
      ) : (
        <RichText doc={entry.body} />
      )}

      {entry.photos.length > 1 && (
        <section aria-labelledby="entry-photos" className="flex flex-col gap-3 pt-2">
          <h2 id="entry-photos" className="text-section">
            Photos
          </h2>
          <PhotoGrid photos={entry.photos} layout="entry" />
        </section>
      )}
      <Comments
        entryId={entry.id}
        comments={comments}
        meId={me.id}
        setupNeeded={setupNeeded}
        savedDraft={commentDraft && { id: commentDraft.id, body: commentDraft.payload.body }}
      />
    </article>
  );
}
