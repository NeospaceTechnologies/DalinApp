import { SubmitButton } from "@/components/app/form-kit";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import type { Child } from "@/lib/queries/family";
import { saveChild } from "@/app/app/children/actions";

export function ChildForm({ child }: { child?: Child }) {
  return (
    <form
      action={saveChild}
      className="flex flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
    >
      <h2 className="font-serif text-card-sm font-semibold">
        {child ? "Edit details" : "Add a child"}
      </h2>
      {child && <input type="hidden" name="id" value={child.id} />}
      <Field id="ch-name" label="Name" required hint="A nickname is fine while you're expecting.">
        <Input id="ch-name" name="name" required maxLength={80} defaultValue={child?.name} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="ch-born" label="Birth date">
          <Input id="ch-born" name="birthDate" type="date" defaultValue={child?.birthDate ?? ""} />
        </Field>
        <Field id="ch-due" label="Or due date" hint="If you're expecting.">
          <Input id="ch-due" name="dueDate" type="date" defaultValue={child?.dueDate ?? ""} />
        </Field>
      </div>
      <Field id="ch-note" label="Note">
        <Textarea
          id="ch-note"
          name="note"
          rows={2}
          maxLength={1000}
          defaultValue={child?.note ?? ""}
        />
      </Field>
      <SubmitButton className="self-start">{child ? "Save" : "Add"}</SubmitButton>
    </form>
  );
}
