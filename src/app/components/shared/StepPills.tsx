/**
 * Алхмын мөр: "1. Авах · 2. Хүргэх · 3. Батлах". Зөвхөн одоогийн алхам тод.
 * Захиалах, захиалга хянах, хүргэгчийн дэлгэц бүгд ижил хэлбэртэй.
 */
export function StepPills({
  steps, current, label = "Алхам",
}: {
  steps: readonly string[];
  current: number;
  label?: string;
}) {
  return (
    <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label={label}>
      {steps.map((s, i) => (
        <li
          key={s}
          aria-current={i === current ? "step" : undefined}
          className={`rounded-[10px] px-2 py-[7px] text-center text-[13px] leading-snug font-bold transition-colors ${
            i === current ? "bg-primary text-primary-foreground" : "bg-primary/10 text-foreground"
          }`}
        >
          {i + 1}. {s}
        </li>
      ))}
    </ol>
  );
}
