"use client";

import { Check, Pencil, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePhotos, updateCaption } from "@/app/app/photos/actions";
import { Button } from "@/components/ui/button";
import { CloudImage } from "@/components/ui/cloud-image";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Lightbox } from "@/components/ui/lightbox";
import { lightboxItems } from "@/components/ui/photo-grid";
import { PhotoTile } from "@/components/ui/photo-tile";
import { formatBytes } from "@/lib/format";
import type { LibraryPhoto } from "@/lib/queries/photos";
import { cn } from "@/lib/utils";

type PhotoLibraryProps = {
  photos: LibraryPhoto[];
  usedBytes: number;
  limitBytes: number;
  page: number;
  hasMore: boolean;
};

/** Every photo of the couple: view, caption, select and delete to free space. */
export function PhotoLibrary({ photos, usedBytes, limitBytes, page, hasMore }: PhotoLibraryProps) {
  const router = useRouter();
  const [index, setIndex] = useState<number | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const share = Math.min(100, Math.round((usedBytes / limitBytes) * 100));

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function remove() {
    setError(undefined);
    const result = await deletePhotos([...selected]);
    if (result.error) return setError(result.error);
    setSelected(new Set());
    setSelecting(false);
    router.refresh();
  }

  function saveCaption(id: string) {
    startTransition(async () => {
      const result = await updateCaption({ id, caption });
      if (result.error) return setError(result.error);
      setEditing(null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-title">Photos</h1>
        {photos.length > 0 &&
          (selecting ? (
            <div className="flex gap-2">
              <ConfirmDialog
                title={`Delete ${selected.size} photo${selected.size === 1 ? "" : "s"}?`}
                description="They're removed from their entries too. This can't be undone."
                onConfirm={remove}
                trigger={(open) => (
                  <Button variant="danger" size="sm" disabled={!selected.size} onClick={open}>
                    <Trash2 aria-hidden className="size-4" strokeWidth={1.8} />
                    Delete {selected.size || ""}
                  </Button>
                )}
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelecting(false);
                  setSelected(new Set());
                }}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setSelecting(true)}>
              Select
            </Button>
          ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-caption text-muted">
          <span>
            {formatBytes(usedBytes)} of {formatBytes(limitBytes)} used
          </span>
          <Link href="/app/plan">Plan</Link>
        </div>
        <div
          role="progressbar"
          aria-label="Photo space used"
          aria-valuenow={share}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 overflow-hidden rounded-full bg-linen"
        >
          <div
            className={cn("h-full rounded-full", share >= 90 ? "bg-danger" : "bg-accent")}
            style={{ width: `${share}%` }}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-tint px-4 py-3 text-danger-text">
          {error}
        </p>
      )}

      {photos.length === 0 ? (
        <p className="text-ink-soft">
          No photos yet. Add some to an entry and they&rsquo;ll all appear here.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 md:grid-cols-5">
          {photos.map((p, i) => (
            <li key={p.id} className="flex flex-col gap-1">
              <PhotoTile tone={i} selected={selected.has(p.id)}>
                <button
                  type="button"
                  aria-label={
                    selecting
                      ? `${selected.has(p.id) ? "Unselect" : "Select"} photo`
                      : `Open photo${p.caption ? `: ${p.caption}` : ""}`
                  }
                  aria-pressed={selecting ? selected.has(p.id) : undefined}
                  onClick={() => (selecting ? toggle(p.id) : setIndex(i))}
                  className="absolute inset-0 cursor-pointer"
                >
                  <CloudImage
                    sources={p.sources}
                    blurDataUrl={p.blurDataUrl}
                    alt={p.alt}
                    fill
                    sizes="(min-width: 768px) 20vw, 33vw"
                    className="object-cover"
                  />
                </button>
                {selecting && selected.has(p.id) && (
                  <span className="pointer-events-none absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-accent-dark text-white">
                    <Check aria-hidden className="size-4" strokeWidth={2.5} />
                  </span>
                )}
              </PhotoTile>
              {editing === p.id ? (
                <form
                  className="flex gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveCaption(p.id);
                  }}
                >
                  <Input
                    aria-label="Caption"
                    value={caption}
                    maxLength={300}
                    onChange={(e) => setCaption(e.target.value)}
                    className="h-9 px-2 text-caption"
                    autoFocus
                  />
                  <button
                    type="submit"
                    aria-label="Save caption"
                    disabled={pending}
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-accent-dark hover:bg-linen"
                  >
                    <Check aria-hidden className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Cancel"
                    onClick={() => setEditing(null)}
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-linen"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                </form>
              ) : (
                <div className="flex min-h-9 items-center gap-1">
                  <p className="flex-1 truncate text-caption text-muted">
                    {p.entry ? (
                      <Link href={`/app/entries/${p.entry.id}`}>{p.entry.title}</Link>
                    ) : (
                      (p.caption ?? "Not in an entry")
                    )}
                  </p>
                  {!selecting && (
                    <button
                      type="button"
                      aria-label="Edit caption"
                      onClick={() => {
                        setEditing(p.id);
                        setCaption(p.caption ?? "");
                      }}
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-linen hover:text-ink"
                    >
                      <Pencil aria-hidden className="size-3.5" strokeWidth={1.8} />
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {(page > 0 || hasMore) && (
        <nav aria-label="More photos" className="flex justify-between">
          {page > 0 ? (
            <Link href={page === 1 ? "/app/photos" : `/app/photos?page=${page - 1}`}>
              Newer photos
            </Link>
          ) : (
            <span />
          )}
          {hasMore && <Link href={`/app/photos?page=${page + 1}`}>Older photos</Link>}
        </nav>
      )}

      <Lightbox items={lightboxItems(photos)} index={index} onIndexChange={setIndex} />
    </div>
  );
}
