/**
 * Алхмын мөр (Figma: "Алхмын төлөв"). Дууссан алхам ✓, одоогийнх нь бараан ногоон.
 * Захиалах, захиалга хянах, хүргэгчийн дэлгэц бүгд ижил хэлбэртэй.
 */
export function StepPills({
  steps, current, currentLabel, label = "Алхам",
}: {
  steps: readonly string[];
  current: number;
  /** Одоогийн алхмын бүтэн нэр ("Авах хаяг") */
  currentLabel?: string;
  label?: string;
}) {
  return (
    <ol className="flex gap-1.5" aria-label={label}>
      {steps.map((s, i) => {
        const now = i === current;
        const done = i < current;
        return (
          <li
            key={s}
            aria-current={now ? "step" : undefined}
            className={`flex-1 min-w-0 flex items-center justify-center gap-[5px] rounded-[10px] border px-1.5 py-1.5 text-[10px] leading-[13px] whitespace-nowrap ${
              now ? "bg-primary border-primary text-primary-foreground font-bold" : done ? "bg-secondary border-secondary text-primary font-semibold" : "bg-input-background border-border text-primary font-semibold"
            }`}
          >
            <span
              className={`shrink-0 w-[19px] h-[19px] rounded-full flex items-center justify-center text-[11px] leading-none font-bold ${
                now ? "hv-badge bg-[var(--step-badge)] text-[var(--step-badge-foreground)]" : done ? "bg-primary/20" : "bg-primary/10"
              }`}
            >
              {done ? <><span aria-hidden>✓</span><span className="sr-only">Дууссан</span></> : i + 1}
            </span>
            {now ? currentLabel ?? s : s}
          </li>
        );
      })}
    </ol>
  );
}
