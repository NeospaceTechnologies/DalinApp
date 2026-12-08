import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-title">Forgot your password?</h1>
        <p className="text-muted">
          Enter your email and we&rsquo;ll send you a link to choose a new one.
        </p>
      </div>
      <ForgotPasswordForm />
      <p className="text-center text-label">
        <Link href="/login">Back to sign in</Link>
      </p>
    </>
  );
}
