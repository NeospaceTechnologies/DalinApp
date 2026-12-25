"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  forgotPassword,
  resetPassword,
  signIn,
  signUp,
  type FormState,
} from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

function TextField({
  name,
  label,
  state,
  type = "text",
  autoComplete,
  hint,
  defaultValue,
}: {
  name: string;
  label: string;
  state: FormState;
  type?: string;
  autoComplete?: string;
  hint?: string;
  defaultValue?: string;
}) {
  const error = state.fieldErrors?.[name];
  const shared = {
    id: name,
    name,
    autoComplete,
    defaultValue: state.values?.[name] ?? defaultValue,
    "aria-invalid": Boolean(error) || undefined,
    "aria-describedby": describedBy(name, { hint, error }),
  };
  return (
    <Field id={name} label={label} hint={hint} error={error}>
      {type === "password" ? <PasswordInput {...shared} /> : <Input {...shared} type={type} />}
    </Field>
  );
}

function FormError({ state }: { state: FormState }) {
  return state.error ? (
    <p role="alert" className="rounded-xl bg-rose-tint px-4 py-3 text-danger-text">
      {state.error}
    </p>
  ) : null;
}

export function SignInForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {linkError && !state.error && (
        <p role="alert" className="rounded-xl bg-rose-tint px-4 py-3 text-danger-text">
          That link has expired or was already used. Sign in, or ask for a new link.
        </p>
      )}
      <TextField name="email" label="Email" type="email" autoComplete="email" state={state} />
      <TextField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        state={state}
      />
      <FormError state={state} />
      <Button type="submit" pending={pending} fullWidth>
        Sign in
      </Button>
      <p className="text-center text-label">
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
    </form>
  );
}

export function SignUpForm({
  next,
  giftCode,
  giftHint,
}: {
  next?: string;
  giftCode?: string;
  giftHint?: string;
}) {
  const [state, action, pending] = useActionState(signUp, {});
  const termsError = state.fieldErrors?.terms;
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <TextField
        name="displayName"
        label="Your first name"
        autoComplete="given-name"
        state={state}
      />
      <TextField name="email" label="Email" type="email" autoComplete="email" state={state} />
      <TextField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters."
        state={state}
      />
      <TextField
        name="giftCode"
        label="Gift code (optional)"
        autoComplete="off"
        hint={giftHint}
        defaultValue={giftCode}
        state={state}
      />
      <label className="flex items-start gap-3 text-label">
        <input
          type="checkbox"
          name="terms"
          className="mt-0.5 size-5 shrink-0 accent-accent-dark"
          aria-invalid={Boolean(termsError) || undefined}
          aria-describedby={termsError ? "terms-error" : undefined}
        />
        <span>
          I&rsquo;m 18 or older, in a serious relationship or married, and I agree to the{" "}
          <Link href="/terms" target="_blank">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" target="_blank">
            privacy policy
          </Link>
          .
        </span>
      </label>
      {termsError && (
        <p id="terms-error" className="-mt-3 text-caption text-danger-text">
          {termsError}
        </p>
      )}
      <label className="flex items-start gap-3 text-label text-ink-soft">
        <input
          type="checkbox"
          name="marketing"
          className="mt-0.5 size-5 shrink-0 accent-accent-dark"
        />
        <span>
          Email me about new features and offers. Optional; you can stop any time in Settings.
        </span>
      </label>
      <FormError state={state} />
      <Button type="submit" pending={pending} fullWidth>
        Start your free trial
      </Button>
      <p className="text-center text-caption text-muted">3 days free. No card needed.</p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPassword, {});
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <TextField name="email" label="Email" type="email" autoComplete="email" state={state} />
      <FormError state={state} />
      <Button type="submit" pending={pending} fullWidth>
        Send me a reset link
      </Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(resetPassword, {});
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <TextField
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters."
        state={state}
      />
      <TextField
        name="confirm"
        label="Type it again"
        type="password"
        autoComplete="new-password"
        state={state}
      />
      <FormError state={state} />
      <Button type="submit" pending={pending} fullWidth>
        Save new password
      </Button>
      <p className="text-center text-caption text-muted">
        You&rsquo;ll stay signed in here and be signed out everywhere else.
      </p>
    </form>
  );
}
