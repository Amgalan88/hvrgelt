import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Plus } from "lucide-react";

/**
 * Дэлгэцийн доод ирмэгийн хэсэг: үндсэн товч үргэлж харагдана.
 *  dark:  төлбөр, хүргэлтийн бараан хувилбар
 *  above: доод цэсний (TabBar) дээр
 *  panel: компьютер дээр захиалагчийн баруун самбарын доод ирмэг
 */
export function BottomBar({ children, dark = false, above = false, panel = false, wide = false }: { children: ReactNode; dark?: boolean; above?: boolean; panel?: boolean; wide?: boolean }) {
  return (
    <div
      className={`fixed inset-x-0 z-30 ${above ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]" : "bottom-0 pb-[env(safe-area-inset-bottom)]"} ${dark ? "bg-[var(--pay)]" : "bg-card border-t border-border"} ${panel ? "md:left-auto md:right-[calc(1.5rem+1px)] md:w-[calc(30rem-2px)] md:bottom-[calc(1.5rem+1px)] md:rounded-b-2xl" : ""}`}
    >
      <div className={`${wide ? "max-w-2xl" : "max-w-[440px]"} ${panel ? "md:max-w-none" : ""} mx-auto px-6 ${above ? "pb-3.5" : "pb-4"} ${dark ? "pt-3.5" : "pt-2.5"}`}>{children}</div>
    </div>
  );
}

export interface TabItem<K extends string> {
  key: K;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

/** Доод цэс. center: голд нь томоор харагдах үндсэн үйлдэл */
export function TabBar<K extends string>({
  items, value, onChange, center, className = "",
}: {
  items: TabItem<K>[];
  value: K | null;
  onChange: (key: NoInfer<K>) => void;
  center?: { label: string; onClick: () => void };
  className?: string;
}) {
  const half = Math.ceil(items.length / 2);
  const tab = (t: TabItem<K>) => {
    const on = t.key === value;
    return (
      <button
        key={t.key}
        type="button"
        onClick={() => onChange(t.key)}
        aria-current={on ? "page" : undefined}
        className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-1 transition-colors ${on ? "text-primary" : "text-muted-foreground"}`}
      >
        <span className={`relative w-14 h-8 rounded-full flex items-center justify-center transition-colors ${on ? "bg-secondary" : ""}`}>
          <t.icon className="w-[22px] h-[22px]" strokeWidth={on ? 2.3 : 1.9} />
          {!!t.badge && (
            <span className="absolute -top-1 left-1/2 ml-1.5 min-w-5 h-5 px-1 bg-primary rounded-full text-primary-foreground text-[11px] leading-none font-bold flex items-center justify-center ring-2 ring-card tabular">{t.badge}</span>
          )}
        </span>
        <span className={`text-[12px] leading-[15px] ${on ? "font-bold" : "font-medium"}`}>{t.label}</span>
      </button>
    );
  };
  return (
    <nav aria-label="Үндсэн цэс" className={`fixed bottom-0 inset-x-0 z-40 bg-card border-t border-border pb-[env(safe-area-inset-bottom)] ${className}`}>
      <div className="max-w-[440px] mx-auto px-2 h-[4.75rem] flex">
        {center ? items.slice(0, half).map(tab) : items.map(tab)}
        {center && (
          <button type="button" onClick={center.onClick} className="relative flex-1 min-w-0 flex flex-col items-center justify-end pb-[13px] text-primary">
            <span className="absolute -top-5 w-14 h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center ring-4 ring-background">
              <Plus className="w-7 h-7" strokeWidth={2.3} />
            </span>
            <span className="text-[12px] leading-[15px] font-bold">{center.label}</span>
          </button>
        )}
        {center && items.slice(half).map(tab)}
      </div>
    </nav>
  );
}

/** Хуудасны дотор хооронд нь солих 2–4 хэсэг */
export function Segment<K extends string>({
  items, value, onChange, label,
}: {
  items: { key: K; label: string; badge?: number }[];
  value: K;
  onChange: (key: NoInfer<K>) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 rounded-[16px] bg-secondary p-1">
      {items.map((t) => {
        const on = t.key === value;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.key)}
            className={`flex-1 min-w-0 min-h-11 px-1.5 rounded-[12px] text-[13px] leading-[17px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${on ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <span className="truncate">{t.label}</span>
            {!!t.badge && (
              <span className={`shrink-0 min-w-5 h-5 px-1.5 rounded-full text-[11px] leading-none font-bold inline-flex items-center justify-center tabular ${on ? "bg-primary text-primary-foreground" : "bg-primary/15 text-primary"}`}>{t.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
