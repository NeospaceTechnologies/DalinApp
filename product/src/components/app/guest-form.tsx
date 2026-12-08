import Link from "next/link";
import { SubmitButton } from "@/components/app/form-kit";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { Guest } from "@/lib/queries/wedding";
import { saveGuest } from "@/app/app/wedding/actions";

/** Add or edit a guest (Server Component form). */
export function GuestForm({
  guest,
  people,
}: {
  guest?: Guest;
  people: { id: string; name: string }[];
}) {
  return (
    <form
      action={saveGuest}
      className="flex flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
    >
      <h2 className="font-serif text-card-sm font-semibold">
        {guest ? "Edit guest" : "Add a guest"}
      </h2>
      {guest && <input type="hidden" name="id" value={guest.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="gu-name"
          label="Name on the invitation"
          required
          hint="A person, couple or family."
        >
          <Input id="gu-name" name="name" required maxLength={120} defaultValue={guest?.name} />
        </Field>
        <Field id="gu-size" label="Seats" hint="Including anyone they may bring.">
          <Input
            id="gu-size"
            name="partySize"
            type="number"
            min={1}
            max={20}
            defaultValue={guest?.partySize ?? 1}
          />
        </Field>
        <Field id="gu-phone" label="Phone">
          <Input
            id="gu-phone"
            name="phone"
            type="tel"
            maxLength={40}
            defaultValue={guest?.phone ?? ""}
          />
        </Field>
        <Field id="gu-email" label="Email">
          <Input
            id="gu-email"
            name="email"
            type="email"
            maxLength={254}
            defaultValue={guest?.email ?? ""}
          />
        </Field>
        <Field id="gu-side" label="Whose guest">
          <Select id="gu-side" name="sideOf" defaultValue={guest?.sideOf ?? ""}>
            <option value="">Both of us</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="gu-group" label="Group" hint="Family, friends, work …">
          <Input
            id="gu-group"
            name="groupName"
            maxLength={60}
            defaultValue={guest?.groupName ?? ""}
          />
        </Field>
        <Field id="gu-table" label="Table">
          <Input
            id="gu-table"
            name="tableName"
            maxLength={60}
            defaultValue={guest?.tableName ?? ""}
          />
        </Field>
      </div>
      <Field id="gu-notes" label="Notes" hint="Only the two of you see these.">
        <Textarea
          id="gu-notes"
          name="notes"
          rows={2}
          maxLength={1000}
          defaultValue={guest?.notes ?? ""}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <SubmitButton>{guest ? "Save guest" : "Add guest"}</SubmitButton>
        {guest && (
          <Link href="/app/wedding/guests" className="flex min-h-11 items-center px-3 font-medium">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}
