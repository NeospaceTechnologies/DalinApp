import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

/** Reached from a reset email (which signs you in) or from Settings. */
export default async function ResetPasswordPage() {
  await requireUser("/reset-password");
  return (
    <>
      <h1 className="text-title">Choose a new password</h1>
      <ResetPasswordForm />
    </>
  );
}
