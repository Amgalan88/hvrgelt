import type { ReactNode } from "react";
import { FlowIcon } from "./FlowIcon";

/** Мөрийн баруун талын товч ("Бичих") */
export const softBtn =
  "shrink-0 min-h-11 px-2.5 rounded-[11px] bg-secondary text-primary text-[12px] leading-[15px] font-semibold inline-flex items-center justify-center gap-1 hover:bg-primary/15 transition-colors disabled:opacity-60";
/** Жижиг товч ("Засах", "Хавсаргасан"). Харагдах хэмжээнээсээ том талбайд дарагдана */
export const chipBtn =
  "relative after:absolute after:-inset-x-2 after:-inset-y-2.5 shrink-0 px-2 py-[5px] rounded-[9px] bg-secondary text-primary text-[12px] leading-[15px] font-bold inline-flex items-center gap-1 hover:bg-primary/15 transition-colors disabled:opacity-60";
/** Бүтэн өргөнтэй үндсэн товч */
export const mainBtn =
  "w-full min-h-[51px] px-[18px] py-[15px] rounded-[16px] bg-primary text-primary-foreground text-[15px] leading-[19px] font-bold inline-flex items-center justify-center gap-[9px] hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-default";
/** Үндсэн товчны хажуугийн туслах товч */
export const subBtn =
  "min-h-[51px] px-4 rounded-[16px] bg-secondary text-primary text-[15px] leading-[19px] font-bold inline-flex items-center justify-center gap-2 hover:bg-primary/15 transition-colors disabled:opacity-60";
/** Бараан хэсэг доторх туслах товч */
export const darkBtn =
  "min-h-[51px] px-4 rounded-[16px] bg-white/10 text-white text-[15px] leading-[19px] font-bold inline-flex items-center justify-center gap-2 hover:bg-white/20 transition-colors disabled:opacity-60";
/** Анхаарал татахгүй үйлдэл ("Захиалга цуцлах") */
export const quietBtn =
  "w-full min-h-11 rounded-[14px] text-[13px] leading-[17px] font-semibold text-muted-foreground inline-flex items-center justify-center gap-1.5 hover:text-foreground transition-colors disabled:opacity-60";
/** Дэлгэцийн том гарчиг */
export const titleCls = "text-[min(28px,calc((100vw-48px)*0.08))] leading-[1.25] tracking-[-0.03em] font-bold focus:outline-none";

/** Захиалгын дэлгэц бүрийн нэг цагаан карт. Мөрүүдийг нимгэн зураас тусгаарлана */
export function OrderCard({ children }: { children: ReactNode }) {
  return <div className="bg-card border border-border rounded-[18px] overflow-hidden divide-y divide-border">{children}</div>;
}

/** next: яг одоо хийх мөр, done: дууссан */
export type RowState = "next" | "done" | undefined;

/** Мөрийн дугаар эсвэл дүрс */
export function RowNumber({ n, small = false, state }: { n: ReactNode; small?: boolean; state?: RowState }) {
  return (
    <span aria-hidden className={`${small ? "w-[25px] h-[25px]" : "w-7 h-7"} shrink-0 rounded-[9px] text-[12px] leading-none font-bold flex items-center justify-center transition-colors ${state === "next" ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"}`}>
      {state === "done" ? <FlowIcon name="checkSmall" /> : n}
    </span>
  );
}

/** Дугаар, гарчиг, утга, доод тайлбар; баруун талд нэг товч */
export function OrderRow({
  n, label, children, sub, action, state, below,
}: {
  n?: ReactNode; label: ReactNode; children?: ReactNode; sub?: ReactNode; action?: ReactNode; state?: RowState;
  /** Мөрийн доор бүтэн өргөнөөр (дуут мессеж) */
  below?: ReactNode;
}) {
  return (
    <div className="px-3 py-[11px]">
      <div className="flex items-center gap-2">
        {n != null && <RowNumber n={n} small state={state} />}
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[12px] leading-[15px] font-semibold text-muted-foreground">{label}</p>
          {children != null && <div className="text-[14px] leading-[18px] font-semibold whitespace-pre-line break-words">{children}</div>}
          {sub && <p className="text-[11px] leading-[14px] text-muted-foreground">{sub}</p>}
        </div>
        {action}
      </div>
      {below}
    </div>
  );
}

/** Картын доод тайлбар. title: одоо хэний ээлж вэ */
export function OrderNotice({ title, icon, children }: { title?: ReactNode; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="px-[9px] py-2">
      <div className="flex items-center gap-[9px] rounded-[14px] bg-secondary text-primary px-3 py-2" role={title ? "status" : undefined}>
        {icon ?? <FlowIcon name="shield" />}
        <div className="min-w-0 flex-1 space-y-0.5">
          {title && <p className="text-[12px] leading-[15px] font-bold">{title}</p>}
          <p className="text-[12px] leading-[15px] font-medium">{children}</p>
        </div>
      </div>
    </div>
  );
}
