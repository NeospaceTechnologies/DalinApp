import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/constants";

/** Lets couples add the app to a phone's Home Screen; iPhones need this for push. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "DaLin",
    description: "A private home for the two of you: diary, photos, notes, plans and dreams.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#FBF8F3",
    theme_color: "#FBF8F3",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
