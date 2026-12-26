import { connection } from "next/server";
import { holidayIsOn } from "@/lib/holiday";

/**
 * The browser-tab icon: the heart with a Santa hat over the holidays, the plain heart
 * after (src/lib/holiday.ts). Both files live in public/icons; this only picks one.
 */
export async function GET() {
  await connection();
  const file = holidayIsOn() ? "/icons/favicon-holiday.ico" : "/icons/favicon.ico";
  return new Response(null, {
    status: 307,
    // Short, so tabs pick up the plain heart soon after the holidays end.
    headers: { Location: file, "Cache-Control": "public, max-age=300" },
  });
}
