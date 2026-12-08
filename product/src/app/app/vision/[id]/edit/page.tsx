import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { VisionForm } from "@/components/app/vision-form";
import { getVision, listVisions } from "@/lib/queries/visions";

export const metadata: Metadata = { title: "Edit vision" };

export default async function EditVisionPage({ params }: PageProps<"/app/vision/[id]/edit">) {
  const { id } = await params;
  const vision = await getVision(id); // checks membership
  if (!vision) notFound();
  if (!vision.canEdit) redirect(`/app/vision/${vision.id}`);
  const { visions } = await listVisions();
  return <VisionForm vision={vision} usedAreas={visions.map((v) => v.area)} />;
}
