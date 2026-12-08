"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  deleteAccount,
  saveCouple,
  saveProfile,
  type SettingsResult,
} from "@/app/app/settings/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { CURRENCIES, FAITHS, PLANS, type Faith, type Stage } from "@/lib/constants";
import { countryOptions, timeZoneOptions } from "@/lib/countries";

function useSave() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<SettingsResult>({});
  const save = (run: () => Promise<SettingsResult>) =>
    startTransition(async () => {
      setResult({});
      const res = await run();
      setResult(res);
      if (res.ok) router.refresh();
    });
  return { pending, result, save };
}

function Result({ result }: { result: SettingsResult }) {
  if (result.error)
    return (
      <p role="alert" className="text-label text-danger-text">
        {result.error}
      </p>
    );
  if (result.ok)
    return (
      <p role="status" className="text-label text-accent-deep">
        Saved.
      </p>
    );
  return null;
}

export function ProfileForm(props: {
  displayName: string;
  faith: Faith | null;
  country: string | null;
  marketing: boolean;
}) {
  const [displayName, setDisplayName] = useState(props.displayName);
  const [country, setCountry] = useState(props.country ?? "");
  const [countries] = useState(() => countryOptions());
  const [faith, setFaith] = useState<Faith>(props.faith ?? "none");
  const [marketing, setMarketing] = useState(props.marketing);
  const { pending, result, save } = useSave();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(() => saveProfile({ displayName, faith, country, marketing }));
      }}
      className="flex flex-col gap-5"
    >
      <Field id="displayName" label="Your first name">
        <Input
          id="displayName"
          value={displayName}
          maxLength={60}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </Field>
      <Field id="faith" label="Your daily scripture" hint="Used only to choose your daily verse.">
        <Select
          id="faith"
          value={faith}
          onChange={(e) => setFaith(e.target.value as Faith)}
          aria-describedby="faith-hint"
        >
          {FAITHS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}: {f.hint}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="country" label="Country" hint="Optional. Helps us plan payments and features.">
        <Select
          id="country"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          aria-describedby="country-hint"
        >
          <option value="">Prefer not to say</option>
          {countries.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </Select>
      </Field>
      <Switch
        label="Email me about new features and offers"
        checked={marketing}
        onCheckedChange={setMarketing}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" pending={pending}>
          Save
        </Button>
        <Result result={result} />
      </div>
    </form>
  );
}

export function CoupleForm(props: {
  name: string;
  stage: Stage;
  anniversary: string | null;
  timeZone: string;
  currency: string;
  readOnly: boolean;
}) {
  const [name, setName] = useState(props.name);
  const [timeZone, setTimeZone] = useState(props.timeZone);
  const [currency, setCurrency] = useState(props.currency);
  const [zones] = useState(() => {
    const all = timeZoneOptions();
    return all.includes(props.timeZone) ? all : [props.timeZone, ...all];
  });
  const [stage, setStage] = useState<Stage>(props.stage);
  const [anniversary, setAnniversary] = useState(props.anniversary ?? "");
  const { pending, result, save } = useSave();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(() => saveCouple({ name, stage, anniversary, timeZone, currency }));
      }}
      className="flex flex-col gap-5"
    >
      <Field id="coupleName" label="Your couple's name">
        <Input
          id="coupleName"
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          disabled={props.readOnly}
        />
      </Field>
      <Field
        id="stage"
        label="Relationship"
        hint={
          stage !== props.stage
            ? stage === "married"
              ? `Congratulations! You'll move to the Married plan ($${PLANS.married.monthly}/month or $${PLANS.married.yearly}/year) at your next renewal. Your wedding records stay.`
              : `You'll move to the Dating plan at your next renewal.`
            : undefined
        }
      >
        <Select
          id="stage"
          value={stage}
          onChange={(e) => setStage(e.target.value as Stage)}
          disabled={props.readOnly}
          aria-describedby={stage !== props.stage ? "stage-hint" : undefined}
        >
          <option value="dating">Dating</option>
          <option value="married">Married</option>
        </Select>
      </Field>
      <Field id="anniversary" label={stage === "married" ? "Wedding day" : "When it started"}>
        <Input
          id="anniversary"
          type="date"
          value={anniversary}
          onChange={(e) => setAnniversary(e.target.value)}
          disabled={props.readOnly}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="timeZone" label="Time zone" hint="Decides when “today” starts and notes arrive.">
          <Select
            id="timeZone"
            value={timeZone}
            onChange={(e) => setTimeZone(e.target.value)}
            disabled={props.readOnly}
            aria-describedby="timeZone-hint"
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replaceAll("_", " ")}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="currency" label="Currency" hint="For your wedding budget and money plan.">
          <Select
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            disabled={props.readOnly}
            aria-describedby="currency-hint"
          >
            {(CURRENCIES.includes(currency) ? CURRENCIES : [currency, ...CURRENCIES]).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {props.readOnly ? (
        <p className="text-label text-muted">Read-only until you choose a plan.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" pending={pending}>
            Save
          </Button>
          <Result result={result} />
        </div>
      )}
    </form>
  );
}

/** Deleting my account, typed confirmation. */
export function DeleteAccountForm({ alone }: { alone: boolean }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const { pending, result, save } = useSave();

  if (!open) {
    return (
      <Button
        variant="ghost"
        className="-ml-3 self-start text-danger-text"
        onClick={() => setOpen(true)}
      >
        Delete my account…
      </Button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(() => deleteAccount({ confirm }));
      }}
      className="flex flex-col gap-4 rounded-xl bg-rose-tint p-4"
    >
      <p className="text-danger-text">
        {alone
          ? "This deletes your account and your whole space: every entry, photo, note and plan. Your subscription is cancelled. This can't be undone."
          : "This deletes your account, your notes, comments and drafts. Your shared diary and photos stay with your partner. This can't be undone."}
      </p>
      <Field id="confirmDelete" label="Type DELETE to confirm">
        <Input
          id="confirmDelete"
          value={confirm}
          autoComplete="off"
          onChange={(e) => setConfirm(e.target.value)}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="danger" pending={pending} disabled={confirm !== "DELETE"}>
          Delete for good
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Keep my account
        </Button>
        <Result result={result} />
      </div>
    </form>
  );
}
