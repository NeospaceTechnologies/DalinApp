import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Start your free trial" };

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  const joining = nextPath?.startsWith("/join/");
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-title">{joining ? "Join your partner" : "Start your free trial"}</h1>
        <p className="text-muted">
          {joining
            ? "Create your account, then you'll join the space your partner set up."
            : "Create your account, then invite your partner. One subscription covers you both."}
        </p>
      </div>
      <SignUpForm next={nextPath} />
      <p className="text-center text-label text-muted">
        Already have an account?{" "}
        <Link href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}>
          Sign in
        </Link>
      </p>
    </>
  );
}
