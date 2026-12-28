import type { ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { RowNumber } from "./OrderCard";

const rowCls = "w-full min-h-[54px] flex items-center gap-2.5 px-3 py-2.5 text-left";

/** Цэс, тохиргооны нэг мөр: дүрс, нэр, тайлбар, баруун талд үйлдэл */
export function MenuRow({
  icon: Icon, label, sub, right, onClick, href, danger = false, chevron = true,
}: {
  icon: LucideIcon;
  label: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  onClick?: () => void;
  href?: string;
  danger?: boolean;
  chevron?: boolean;
}) {
  const body = (
    <>
      <RowNumber n={<Icon className={`w-4 h-4 ${danger ? "text-destructive" : ""}`} strokeWidth={2} />} />
      <span className="min-w-0 flex-1">
        <span className={`block text-[14px] leading-[18px] font-semibold ${danger ? "text-destructive" : ""}`}>{label}</span>
        {sub && <span className="block mt-0.5 text-[12px] leading-[16px] font-normal text-muted-foreground">{sub}</span>}
      </span>
      {right ?? ((onClick || href) && chevron && <ChevronRight aria-hidden className="shrink-0 w-4 h-4 text-muted-foreground" />)}
    </>
  );
  if (href) return <a href={href} className={`${rowCls} hover:bg-secondary/50 transition-colors`}>{body}</a>;
  if (onClick) return <button type="button" onClick={onClick} className={`${rowCls} hover:bg-secondary/50 transition-colors`}>{body}</button>;
  return <div className={rowCls}>{body}</div>;
}

/** Бүлгийн гарчиг */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 min-h-7 px-0.5">
      <h2 className="text-[15px] leading-[19px] tracking-normal font-bold">{children}</h2>
      {action}
    </div>
  );
}
