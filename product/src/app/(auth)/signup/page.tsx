import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/auth/auth-forms";
import { CURRENT_GIFT, giftIsOn } from "@/lib/gift";

export const metadata: Metadata = { title: "Start your free trial" };

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const { next, code } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  const joining = nextPath?.startsWith("/join/");
  // Partners joining a space don't need a code: the space has the trial.
  const giftOn = !joining && giftIsOn();
  const giftCode = typeof code === "string" ? code.slice(0, 24) : undefined;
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
      {giftOn && (
        <p className="rounded-xl bg-rose-tint px-4 py-3 text-label text-accent-deep">
          Christmas gift: sign up by {CURRENT_GIFT.redeemBy} with the code{" "}
          <strong className="font-semibold">{CURRENT_GIFT.code}</strong> and Dalin is free until{" "}
          {CURRENT_GIFT.until}.
        </p>
      )}
      <SignUpForm
        next={nextPath}
        giftCode={giftCode ?? undefined}
        giftHint={giftOn ? "Leave empty if you don't have one." : undefined}
      />
      <p className="text-center text-label text-muted">
        Already have an account?{" "}
        <Link href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}>
          Sign in
        </Link>
      </p>
    </>
  );
}
