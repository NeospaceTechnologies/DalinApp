"use client";

import { Camera } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { setAvatar } from "@/app/app/settings/actions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { ImageSource } from "@/lib/cloudinary";
import { UploadError, uploadAvatar } from "./upload-photo";

/** Your profile photo: private to the two of you, EXIF-free, 1024px at most. */
export function AvatarForm({ name, image }: { name: string; image: ImageSource[] | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [progress, setProgress] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  async function change(file: File | undefined) {
    if (!file) return;
    setError(undefined);
    setProgress(0);
    try {
      await uploadAvatar(file, setProgress);
      router.refresh();
    } catch (e) {
      setError(e instanceof UploadError ? e.message : "That photo couldn't be uploaded.");
    } finally {
      setProgress(null);
    }
  }

  function remove() {
    setError(undefined);
    startTransition(async () => {
      const res = await setAvatar(null);
      if (res.error) setError(res.error);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-4">
        <Avatar name={name} image={image} size="lg" />
        <div className="flex flex-col gap-2">
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              void change(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => input.current?.click()}
              pending={progress !== null}
            >
              {progress === null && <Camera aria-hidden className="size-4.5" strokeWidth={1.8} />}
              {progress !== null ? `Uploading ${progress}%` : image ? "Change photo" : "Add photo"}
            </Button>
            {image && progress === null && (
              <Button variant="ghost" size="sm" onClick={remove} disabled={pending}>
                Remove
              </Button>
            )}
          </div>
          <p className="text-caption text-muted">Only the two of you see profile photos.</p>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-caption text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}
