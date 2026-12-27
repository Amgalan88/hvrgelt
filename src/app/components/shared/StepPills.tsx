import { Check } from "lucide-react";

/**
 * Алхмын мөр: "1. Авах · 2. Хүргэх · 3. Батлах".
 * Захиалах, захиалга хянах, хүргэгчийн дэлгэц бүгд ижил хэлбэртэй.
 */
export function StepPills({
  steps, current, onSelect, label = "Алхам",
}: {
  steps: readonly string[];
  /** Одоогийн алхам; steps.length-ээс их бол бүгд дууссан */
  current: number;
  /** Дууссан алхам руу буцах (өгөөгүй бол зөвхөн харуулна) */
  onSelect?: (i: number) => void;
  label?: string;
}) {
  return (
    <ol className="flex gap-1.5" aria-label={label}>
      {steps.map((s, i) => {
        const done = i < current;
        const now = i === current;
        const cls = `w-full h-full min-h-11 px-1.5 rounded-[10px] text-sm font-semibold leading-tight inline-flex items-center justify-center gap-1 text-center transition-colors ${
          now ? "bg-primary text-primary-foreground" : done ? "bg-primary/12 text-primary" : "bg-secondary text-muted-foreground"
        }`;
        const body = (
          <>
            {done ? <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={3} aria-label="Дууссан" /> : <span className="tabular">{i + 1}.</span>}
            <span>{s}</span>
          </>
        );
        return (
          <li key={s} className="flex-1 min-w-0" aria-current={now ? "step" : undefined}>
            {done && onSelect
              ? <button type="button" onClick={() => onSelect(i)} className={`${cls} hover:bg-primary/20`}>{body}</button>
              : <span className={cls}>{body}</span>}
          </li>
        );
      })}
    </ol>
  );
}
