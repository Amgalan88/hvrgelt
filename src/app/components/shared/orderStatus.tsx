import type { ReactNode } from "react";
import type { OrderStatus } from "./types";

/** action: таны ээлж, wait: бусад хүн ажиллаж байна, done: дууссан, cancelled: цуцлагдсан */
export type Tone = "action" | "wait" | "done" | "cancelled";
export interface Turn { tone: Tone; label: string }

/**
 * Төлөв бүрд хэн юу хийх ээлжтэй вэ. Захиалагч, оператор хоёр нэг эх сурвалжаас
 * уншдаг тул хоёр талд ижил утгатай харагдана.
 */
const TURNS: Record<OrderStatus, { customer: Turn; operator: Turn }> = {
  шинэ: { customer: { tone: "wait", label: "Үнэ тогтоож байна" }, operator: { tone: "action", label: "Үнэ тогтоох" } },
  "үнэ батлах": { customer: { tone: "action", label: "Үнээ зөвшөөрөх" }, operator: { tone: "wait", label: "Захиалагч үнэ зөвшөөрнө" } },
  "төлбөр хүлээж байна": { customer: { tone: "action", label: "Төлбөрөө хийх" }, operator: { tone: "wait", label: "Захиалагч төлбөр хийнэ" } },
  "жолооч хайж байна": { customer: { tone: "wait", label: "Хүргэгч хайж байна" }, operator: { tone: "action", label: "Хүргэгч томилох" } },
  томилогдсон: { customer: { tone: "wait", label: "Хүргэгч ирж байна" }, operator: { tone: "wait", label: "Хүргэгч авахаар явж байна" } },
  авсан: { customer: { tone: "wait", label: "Замдаа" }, operator: { tone: "wait", label: "Хүргэгч хүргэж байна" } },
  хүргэгдсэн: { customer: { tone: "done", label: "Хүргэгдсэн" }, operator: { tone: "done", label: "Хүргэгдсэн" } },
  цуцлагдсан: { customer: { tone: "cancelled", label: "Цуцлагдсан" }, operator: { tone: "cancelled", label: "Цуцлагдсан" } },
};

export function turnOf(status: OrderStatus, who: "customer" | "operator"): Turn {
  return (TURNS[status] ?? TURNS["шинэ"])[who];
}

const TONE_CLS: Record<Tone, string> = {
  action: "bg-primary text-primary-foreground",
  wait: "bg-secondary text-primary",
  done: "bg-secondary text-muted-foreground",
  cancelled: "border border-border text-muted-foreground",
};

/** Төлөвийн тэмдэг. Зөвхөн таны хийх ажил дүүрэн ногоон */
export function StatusChip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 max-w-full px-2 py-1 rounded-[9px] text-[11px] leading-[14px] font-bold ${TONE_CLS[tone]}`}>
      {tone === "action" && <span aria-hidden className="shrink-0 w-1.5 h-1.5 rounded-full bg-[var(--step-badge)]" />}
      {tone === "done" && <span aria-hidden>✓</span>}
      <span className="truncate">{children}</span>
    </span>
  );
}
