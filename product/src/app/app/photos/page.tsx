import type { Metadata } from "next";
import { PhotoLibrary } from "@/components/app/photo-library";
import { requireCouple } from "@/lib/auth";
import { PLANS } from "@/lib/constants";
import { getPhotoLibrary } from "@/lib/queries/photos";

export const metadata: Metadata = { title: "Photos" };

export default async function PhotosPage({ searchParams }: PageProps<"/app/photos">) {
  const { couple } = await requireCouple("/app/photos");
  const raw = Number((await searchParams).page);
  const page = Number.isInteger(raw) && raw > 0 ? raw : 0;
  const { photos, hasMore } = await getPhotoLibrary(page);
  return (
    <PhotoLibrary
      photos={photos}
      usedBytes={couple.storageUsedBytes}
      limitBytes={PLANS[couple.stage].storageGb * 1024 ** 3}
      page={page}
      hasMore={hasMore}
    />
  );
}
