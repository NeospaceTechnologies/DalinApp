import { BookOpen, Heart, HandHeart, Sparkles, Sunrise, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  SCRIPTURE_NOTICE,
  WORD_KINDS,
  type DailyWord,
  type Faith,
  type WordKind,
} from "@/lib/daily-words";

const KINDS: Record<WordKind, { label: string; icon: LucideIcon }> = {
  Scripture: { label: "Scripture for today", icon: BookOpen },
  Love: { label: "Love for today", icon: Heart },
  Romance: { label: "Romance for today", icon: Sparkles },
  Faith: { label: "Faith for today", icon: HandHeart },
  Motivation: { label: "Encouragement for today", icon: Sunrise },
};

/** Today's words: scripture full width (when the reader has a faith), the rest in a grid. */
export function DailyWords({
  words,
  faith,
}: {
  words: Partial<Record<WordKind, DailyWord>>;
  faith: Faith;
}) {
  const scripture = words.Scripture;
  const rest = WORD_KINDS.filter((k) => k !== "Scripture")
    .map((k) => words[k])
    .filter((w): w is DailyWord => Boolean(w));
  return (
    <div className="flex flex-col gap-3">
      {scripture && faith !== "none" && (
        <div className="flex flex-col gap-1.5">
          <DailyWordCard word={scripture} />
          <p className="px-1 text-micro leading-snug text-muted">{SCRIPTURE_NOTICE[faith]}</p>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {rest.map((word) => (
          <DailyWordCard key={word.kind} word={word} compact />
        ))}
      </div>
    </div>
  );
}

/** One word of the day: new every morning, different for each partner. */
export function DailyWordCard({ word, compact = false }: { word: DailyWord; compact?: boolean }) {
  const { label, icon: Icon } = KINDS[word.kind];
  return (
    <figure
      className={cn(
        "flex flex-col rounded-xl border border-sand bg-ivory",
        compact ? "gap-2 px-4 py-4" : "gap-3 px-5 py-5 md:px-6",
      )}
    >
      <figcaption className="flex items-center gap-2 text-caption font-medium tracking-[1px] text-muted uppercase">
        <Icon aria-hidden className="size-4 text-accent" strokeWidth={1.8} />
        {label}
      </figcaption>
      <blockquote
        className={cn(
          "font-serif leading-snug font-medium italic",
          compact ? "text-card-sm" : "text-quote md:text-card",
        )}
      >
        &ldquo;{word.text}&rdquo;
      </blockquote>
      {word.source && <p className="text-label font-medium text-accent-dark">{word.source}</p>}
    </figure>
  );
}
