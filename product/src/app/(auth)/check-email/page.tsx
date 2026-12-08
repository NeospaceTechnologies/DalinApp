import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Check your email", robots: { index: false } };

export default async function CheckEmailPage({ searchParams }: PageProps<"/check-email">) {
  const { email, reset } = await searchParams;
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <MailCheck aria-hidden className="size-10 text-accent" strokeWidth={1.5} />
      <h1 className="text-title">Check your email</h1>
      <p className="text-ink-soft">
        {reset ? "If there's an account for " : "We sent a link to "}
        <strong className="font-semibold">
          {typeof email === "string" ? email : "your inbox"}
        </strong>
        {reset
          ? ", we've sent a link to choose a new password."
          : ". Open it to confirm your account."}
      </p>
      <p className="text-caption text-muted">
        Nothing there? Check your spam folder, or <Link href="/login">go back</Link>.
      </p>
    </div>
  );
}
