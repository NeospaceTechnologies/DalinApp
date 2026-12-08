import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/app/back-link";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { WEDDING_BUDGET_CATEGORIES } from "@/lib/constants";
import { formatLongDate, formatMoney } from "@/lib/format";
import { listBudget, requireWedding, type BudgetItem } from "@/lib/queries/wedding";
import { deleteBudgetItem, saveBudgetItem } from "../actions";

export const metadata: Metadata = { title: "Wedding budget" };

export default async function BudgetPage({ searchParams }: PageProps<"/app/wedding/budget">) {
  const params = await searchParams;
  const wedding = await requireWedding();
  const items = await listBudget();
  const money = (n: number) => formatMoney(n, wedding.currency);
  const editing =
    typeof params.edit === "string" ? items.find((i) => i.id === params.edit) : undefined;
  const planned = items.reduce((n, b) => n + (b.actual ?? b.estimated), 0);
  const paid = items.reduce((n, b) => n + b.paid, 0);
  const categories = [...new Set(items.map((i) => i.category))];

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-5">
      <BackLink href="/app/wedding">Wedding planner</BackLink>
      <h1 className="text-title">Budget</h1>
      <FormNotice params={params} />

      <section aria-label="Totals" className="grid grid-cols-3 gap-3">
        <Total
          label="Budget"
          value={wedding.budgetTotal !== null ? money(wedding.budgetTotal) : "Not set"}
        />
        <Total label="Planned" value={money(planned)} />
        <Total label="Paid" value={money(paid)} />
      </section>
      {wedding.budgetTotal !== null && (
        <p className={planned > wedding.budgetTotal ? "text-danger-text" : "text-muted"}>
          {planned > wedding.budgetTotal
            ? `${money(planned - wedding.budgetTotal)} over budget.`
            : `${money(wedding.budgetTotal - planned)} left to plan.`}{" "}
          {money(planned - paid)} still to pay.
        </p>
      )}

      {categories.map((c) => {
        const rows = items.filter((i) => i.category === c);
        return (
          <section key={c} className="flex flex-col gap-2">
            <h2 className="flex items-baseline justify-between font-serif text-card-sm font-semibold">
              {c}
              <span className="font-sans text-label font-normal text-muted">
                {money(rows.reduce((n, b) => n + (b.actual ?? b.estimated), 0))}
              </span>
            </h2>
            <ul className="flex flex-col gap-2">
              {rows.map((b) => (
                <li key={b.id} className="flex items-start gap-2 rounded-xl bg-linen px-4 py-3">
                  <Link
                    href={`/app/wedding/budget?edit=${b.id}#budget-form`}
                    className="flex flex-1 flex-col text-ink no-underline"
                  >
                    <span className="font-medium">{b.item}</span>
                    <span className="text-caption text-muted">
                      {[
                        b.vendor,
                        b.actual !== null
                          ? `${money(b.actual)} (est. ${money(b.estimated)})`
                          : `est. ${money(b.estimated)}`,
                        `${money(b.paid)} paid`,
                        b.dueDate && `due ${formatLongDate(b.dueDate)}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>
                  <DeleteButton
                    iconOnly
                    label={`Delete ${b.item}`}
                    title="Delete this item?"
                    description="It will be removed from your budget."
                    action={deleteBudgetItem.bind(null, b.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <BudgetForm key={editing?.id ?? "new"} item={editing} />
    </div>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-linen p-3">
      <span className="text-caption text-muted">{label}</span>
      <span className="font-serif text-card-sm leading-tight font-semibold break-words">
        {value}
      </span>
    </div>
  );
}

function BudgetForm({ item }: { item?: BudgetItem }) {
  return (
    <form
      id="budget-form"
      action={saveBudgetItem}
      className="flex scroll-mt-24 flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
    >
      <h2 className="font-serif text-card-sm font-semibold">
        {item ? "Edit item" : "Add an item"}
      </h2>
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="b-cat" label="Category" required>
          <Input
            id="b-cat"
            name="category"
            list="budget-categories"
            required
            maxLength={60}
            defaultValue={item?.category}
          />
          <datalist id="budget-categories">
            {WEDDING_BUDGET_CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field id="b-item" label="Item" required>
          <Input id="b-item" name="item" required maxLength={160} defaultValue={item?.item} />
        </Field>
        <Field id="b-vendor" label="Vendor">
          <Input id="b-vendor" name="vendor" maxLength={160} defaultValue={item?.vendor ?? ""} />
        </Field>
        <Field id="b-contact" label="Contact">
          <Input id="b-contact" name="contact" maxLength={200} defaultValue={item?.contact ?? ""} />
        </Field>
        <Field id="b-est" label="Estimate">
          <Input
            id="b-est"
            name="estimated"
            inputMode="decimal"
            defaultValue={item?.estimated ?? ""}
          />
        </Field>
        <Field id="b-act" label="Actual cost" hint="Once you know it.">
          <Input id="b-act" name="actual" inputMode="decimal" defaultValue={item?.actual ?? ""} />
        </Field>
        <Field id="b-paid" label="Paid so far">
          <Input id="b-paid" name="paid" inputMode="decimal" defaultValue={item?.paid ?? ""} />
        </Field>
        <Field id="b-due" label="Payment due">
          <Input id="b-due" name="dueDate" type="date" defaultValue={item?.dueDate ?? ""} />
        </Field>
      </div>
      <Field id="b-notes" label="Notes">
        <Textarea
          id="b-notes"
          name="notes"
          rows={2}
          maxLength={1000}
          defaultValue={item?.notes ?? ""}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <SubmitButton>{item ? "Save" : "Add"}</SubmitButton>
        {item && (
          <Link href="/app/wedding/budget" className="flex min-h-11 items-center px-3 font-medium">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}
