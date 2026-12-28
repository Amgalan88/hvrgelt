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

/** Захиалгын дэлгэц бүрийн нэг цагаан карт. Мөрүүдийг нимгэн зураас тусгаарлана */
export function OrderCard({ children }: { children: ReactNode }) {
  return <div className="bg-card border border-border rounded-[18px] overflow-hidden divide-y divide-border">{children}</div>;
}

/** Мөрийн дугаар */
export function RowNumber({ n, small = false }: { n: ReactNode; small?: boolean }) {
  return (
    <span aria-hidden className={`${small ? "w-[25px] h-[25px]" : "w-7 h-7"} shrink-0 rounded-[9px] bg-secondary text-primary text-[12px] leading-none font-bold flex items-center justify-center`}>
      {n}
    </span>
  );
}

/** Дугаар, гарчиг, утга, доод тайлбар; баруун талд нэг товч */
export function OrderRow({ n, label, children, sub, action }: { n?: ReactNode; label: ReactNode; children?: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-3 py-[11px]">
      {n != null && <RowNumber n={n} small />}
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-[12px] leading-[15px] font-semibold text-muted-foreground">{label}</p>
        {children != null && <div className="text-[14px] leading-[18px] font-semibold whitespace-pre-line break-words">{children}</div>}
        {sub && <p className="text-[11px] leading-[14px] text-muted-foreground">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** Картын доод тайлбар */
export function OrderNotice({ children }: { children: ReactNode }) {
  return (
    <div className="px-[9px] py-2">
      <div className="flex items-center gap-[9px] rounded-[14px] bg-secondary text-primary px-3 py-2">
        <FlowIcon name="shield" />
        <p className="flex-1 text-[12px] leading-[15px] font-medium">{children}</p>
      </div>
    </div>
  );
}
