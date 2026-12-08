"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/(auth)/actions";
import { createCouple, joinCouple } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FAITHS, STAGES, type Stage } from "@/lib/constants";
import { cn } from "@/lib/utils";

function Choice({
  name,
  value,
  label,
  hint,
  defaultChecked,
  onChange,
}: {
  name: string;
  value: string;
  label: string;
  hint: string;
  defaultChecked?: boolean;
  onChange?: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-linen p-4",
        "has-checked:border-accent-dark has-checked:bg-rose-tint",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        onChange={onChange}
        className="mt-1 size-4.5 shrink-0 accent-accent-dark"
      />
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        <span className="text-caption text-muted">{hint}</span>
      </span>
    </label>
  );
}

function FaithPicker({ state }: { state: FormState }) {
  const error = state.fieldErrors?.faith;
  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-describedby={error ? "faith-error" : "faith-hint"}
    >
      <legend className="mb-1 text-label font-medium">Your daily scripture</legend>
      <p id="faith-hint" className="mb-1 text-caption text-muted">
        Just for you; your partner chooses their own. Used only to pick your daily verse.
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        {FAITHS.map((f) => (
          <Choice
            key={f.value}
            name="faith"
            value={f.value}
            label={f.label}
            hint={f.hint}
            defaultChecked={state.values?.faith === f.value}
          />
        ))}
      </div>
      {error && (
        <p id="faith-error" className="text-caption text-danger-text">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function FormError({ state }: { state: FormState }) {
  return state.error ? (
    <p role="alert" className="rounded-xl bg-rose-tint px-4 py-3 text-danger-text">
      {state.error}
    </p>
  ) : null;
}

/** Sends this device's time zone, so "today" in the diary matches where you live. */
function BrowserTimeZone() {
  const [zone] = useState(() =>
    typeof Intl === "undefined" ? "" : Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  return <input type="hidden" name="timeZone" value={zone} suppressHydrationWarning />;
}

export function CreateCoupleForm({ myName }: { myName: string }) {
  const [state, action, pending] = useActionState(createCouple, {});
  const [stage, setStage] = useState<Stage | "">((state.values?.stage as Stage) ?? "");
  const err = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <BrowserTimeZone />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-label font-medium">Where are you two?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {STAGES.map((s) => (
            <Choice
              key={s.value}
              name="stage"
              value={s.value}
              label={s.label}
              hint={s.hint}
              defaultChecked={state.values?.stage === s.value}
              onChange={() => setStage(s.value)}
            />
          ))}
        </div>
        {err.stage && <p className="text-caption text-danger-text">{err.stage}</p>}
      </fieldset>

      <Field
        id="name"
        label="What should we call you two?"
        hint={`For example, ${myName} & Sam.`}
        error={err.name}
      >
        <Input
          id="name"
          name="name"
          maxLength={80}
          defaultValue={state.values?.name}
          aria-invalid={Boolean(err.name) || undefined}
          aria-describedby={describedBy("name", { hint: true, error: err.name })}
        />
      </Field>

      <Field
        id="anniversary"
        label={stage === "married" ? "Wedding day (optional)" : "When it started (optional)"}
        hint="We'll count the days and remind you both of your anniversary."
        error={err.anniversary}
      >
        <Input
          id="anniversary"
          name="anniversary"
          type="date"
          defaultValue={state.values?.anniversary}
          aria-describedby={describedBy("anniversary", { hint: true, error: err.anniversary })}
        />
      </Field>

      <FaithPicker state={state} />
      <FormError state={state} />
      <Button type="submit" pending={pending} fullWidth>
        Create our space
      </Button>
    </form>
  );
}

export function JoinCoupleForm({ code }: { code?: string }) {
  const [state, action, pending] = useActionState(joinCouple, {});
  const err = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <Field
        id="code"
        label="Invite code from your partner"
        hint="10 letters and numbers, like 3F9A1-C0B7E."
        error={err.code}
      >
        <Input
          id="code"
          name="code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          defaultValue={state.values?.code ?? code}
          className="font-medium tracking-widest uppercase"
          aria-invalid={Boolean(err.code) || undefined}
          aria-describedby={describedBy("code", { hint: true, error: err.code })}
        />
      </Field>
      <FaithPicker state={state} />
      <FormError state={state} />
      <Button type="submit" pending={pending} fullWidth>
        Join my partner
      </Button>
    </form>
  );
}
