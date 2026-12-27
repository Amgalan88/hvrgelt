import type { ReactNode } from "react";

/** Цайвар өнгөт жижиг товч: мөр бүрийн баруун талд нэг л байна */
export const softBtn =
  "shrink-0 min-h-11 px-3 rounded-[10px] bg-primary/12 text-primary text-base font-bold inline-flex items-center justify-center gap-1.5 hover:bg-primary/20 transition-colors disabled:opacity-60";
/** Бүтэн өргөнтэй үндсэн товч */
export const mainBtn =
  "w-full min-h-12 px-3 rounded-[10px] bg-primary text-primary-foreground text-base font-bold inline-flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-default";

/** Захиалгын дэлгэц бүрийн нэг цагаан карт. Мөрүүдийг нимгэн зураас тусгаарлана */
export function OrderCard({ children }: { children: ReactNode }) {
  return <div className="bg-card border border-border rounded-[13px] p-3 divide-y divide-border">{children}</div>;
}

/** Зүүн талд гарчиг, тайлбар; баруун талд нэг товч */
export function OrderRow({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <p className="text-base font-bold leading-snug">{title}</p>
        {children != null && <div className="mt-0.5 text-base leading-[1.45] whitespace-pre-line break-words">{children}</div>}
      </div>
      {action}
    </div>
  );
}

/** Картын доод тайлбар хайрцаг */
export function OrderNotice({ children }: { children: ReactNode }) {
  return <div className="pt-2.5"><p className="rounded-[9px] bg-primary/10 p-[9px] text-base leading-[1.45]">{children}</p></div>;
}
