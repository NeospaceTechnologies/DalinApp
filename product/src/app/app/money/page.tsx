import { addMonths, format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { requireStage } from "@/lib/auth";
import { MONEY_CATEGORY_SUGGESTIONS, MONEY_KINDS } from "@/lib/constants";
import { formatMoney, todayInDiary } from "@/lib/format";
import { listMoney, type MoneyItem } from "@/lib/queries/family";
import { addMoneyItem, copyMonth, deleteMoneyItem, updateMoneyActual } from "./actions";

export const metadata: Metadata = { title: "Money" };

export default async function MoneyPage({ searchParams }: PageProps<"/app/money">) {
  const me = await requireStage("married");
  const params = await searchParams;
  const current = todayInDiary(me.timeZone).slice(0, 7);
  const ym = typeof params.m === "string" && /^\d{4}-\d{2}$/.test(params.m) ? params.m : current;
  const month = `${ym}-01`;
  const prev = format(addMonths(parseISO(month), -1), "yyyy-MM-dd");
  const next = format(addMonths(parseISO(month), 1), "yyyy-MM-dd");
  const items = await listMoney(month);
  const fmt = (n: number) => formatMoney(n, me.currency);
  const sum = (kind: string, field: "planned" | "actual") =>
    items
      .filter((i) => i.kind === kind)
      .reduce((n, i) => n + (field === "planned" ? i.planned : (i.actual ?? 0)), 0);
  const left = (f: "planned" | "actual") => sum("income", f) - sum("expense", f) - sum("saving", f);

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Money</h1>
        <p className="text-muted">
          A simple monthly plan for your home: what comes in, what goes out, and what you set aside.
          Amounts in {me.currency} (change it in Settings).
        </p>
      </header>
      <FormNotice params={params} />

      <nav aria-label="Month" className="flex items-center justify-between gap-2">
        <Link
          href={`/app/money?m=${prev.slice(0, 7)}`}
          aria-label="Previous month"
          className="flex size-11 items-center justify-center rounded-xl hover:bg-linen"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </Link>
        <span className="font-serif text-section">{format(parseISO(month), "MMMM yyyy")}</span>
        <Link
          href={`/app/money?m=${next.slice(0, 7)}`}
          aria-label="Next month"
          className="flex size-11 items-center justify-center rounded-xl hover:bg-linen"
        >
          <ChevronRight aria-hidden className="size-5" />
        </Link>
      </nav>

      <section aria-label="Summary" className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1 rounded-xl bg-linen p-3">
          <span className="text-caption text-muted">Left over (plan)</span>
          <span
            className={`font-serif text-card-sm font-semibold ${left("planned") < 0 ? "text-danger-text" : ""}`}
          >
            {fmt(left("planned"))}
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl bg-linen p-3">
          <span className="text-caption text-muted">Left over (actual)</span>
          <span
            className={`font-serif text-card-sm font-semibold ${left("actual") < 0 ? "text-danger-text" : ""}`}
          >
            {fmt(left("actual"))}
          </span>
        </div>
      </section>

      {items.length === 0 && (
        <EmptyState
          title="No plan for this month yet"
          description="Add your income first, then spending and saving."
          action={
            <form action={copyMonth.bind(null, prev, month)}>
              <SubmitButton variant="secondary" size="sm">
                Copy last month&rsquo;s plan
              </SubmitButton>
            </form>
          }
        />
      )}

      {MONEY_KINDS.map((k) => (
        <section key={k.value} id={k.value} className="flex scroll-mt-24 flex-col gap-2">
          <h2 className="flex items-baseline justify-between text-section">
            {k.label}
            <span className="font-sans text-label text-muted">
              {fmt(sum(k.value, "actual"))} of {fmt(sum(k.value, "planned"))}
            </span>
          </h2>
          <ul className="flex flex-col gap-2">
            {items
              .filter((i) => i.kind === k.value)
              .map((i) => (
                <Row key={i.id} item={i} month={month} />
              ))}
          </ul>
          <form action={addMoneyItem} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="month" value={month} />
            <input type="hidden" name="kind" value={k.value} />
            <Input
              name="category"
              list={`cat-${k.value}`}
              required
              maxLength={60}
              placeholder="Category"
              aria-label={`${k.label} category`}
              className="h-11 min-w-36 flex-1"
            />
            <datalist id={`cat-${k.value}`}>
              {MONEY_CATEGORY_SUGGESTIONS[k.value].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <Input
              name="planned"
              inputMode="decimal"
              placeholder="Planned"
              aria-label="Planned amount"
              className="h-11 w-28"
            />
            <SubmitButton variant="secondary" size="sm">
              <Plus aria-hidden className="size-4" strokeWidth={2} />
              Add
            </SubmitButton>
          </form>
        </section>
      ))}
    </div>
  );
}

function Row({ item: i, month }: { item: MoneyItem; month: string }) {
  return (
    <li
      id={`i-${i.id}`}
      className="flex scroll-mt-24 flex-wrap items-center gap-2 rounded-xl bg-linen px-4 py-2"
    >
      <span className="min-w-28 flex-1 font-medium">
        {i.category}
        {i.label && <span className="font-normal text-muted"> · {i.label}</span>}
      </span>
      <form
        action={updateMoneyActual.bind(null, i.id, month)}
        className="flex items-center gap-1.5"
      >
        <Input
          name="planned"
          inputMode="decimal"
          defaultValue={i.planned}
          aria-label={`Planned for ${i.category}`}
          className="h-10 w-24 px-2"
        />
        <Input
          name="actual"
          inputMode="decimal"
          defaultValue={i.actual ?? ""}
          placeholder="Actual"
          aria-label={`Actual for ${i.category}`}
          className="h-10 w-24 px-2"
        />
        <SubmitButton variant="ghost" size="sm">
          Save
        </SubmitButton>
      </form>
      <DeleteButton
        iconOnly
        label={`Delete ${i.category}`}
        title="Delete this line?"
        description="It will be removed from this month's plan."
        action={deleteMoneyItem.bind(null, i.id, month)}
      />
    </li>
  );
}
