import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  return (
    <>
      <h1 className="text-title">Welcome back</h1>
      <SignInForm next={nextPath} linkError={error === "link"} />
      <p className="text-center text-label text-muted">
        New here?{" "}
        <Link href={nextPath ? `/signup?next=${encodeURIComponent(nextPath)}` : "/signup"}>
          Start your free trial
        </Link>
      </p>
    </>
  );
}
