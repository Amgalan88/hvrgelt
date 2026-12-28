import { useState, type ReactNode } from "react";
import { CircleHelp, LogOut, Menu as MenuIcon, Moon, type LucideIcon } from "lucide-react";
import { Switch } from "./Field";
import { LogoMark } from "./Logo";
import { MenuRow } from "./Menu";
import { OrderCard } from "./OrderCard";
import { Sheet, roundBtn } from "./Sheet";

export interface MenuEntry { icon: LucideIcon; label: string; sub?: string; onClick: () => void }

interface RoleHeaderProps {
  /** Хэрэглэгч эсвэл байгууллагын нэр */
  title: string;
  /** Үүрэг, үнэлгээ гэх мэт нэмэлт мөр */
  subtitle?: ReactNode;
  /** Агуулгын өргөнтэй тааруулна */
  wide?: boolean;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onLogout: () => void;
  onHelp?: () => void;
  menu?: MenuEntry[];
  /** Цэсэнд орох бэлэн мөрүүд (мэдэгдэл гэх мэт) */
  children?: ReactNode;
}

/** Хүргэгч, оператор, партнёр, супер админы нийтлэг толгой. Бүх тохиргоо нэг цэсэнд */
export function RoleHeader({ title, subtitle, wide = false, theme, onToggleTheme, onLogout, onHelp, menu = [], children }: RoleHeaderProps) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-md pt-[env(safe-area-inset-top)]">
      <div className={`${wide ? "max-w-2xl lg:max-w-5xl" : "max-w-[440px]"} mx-auto px-6 h-[58px] flex items-center gap-3`}>
        <LogoMark size={38} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-[19px] font-bold truncate">{title}</p>
          {subtitle && <div className="text-[12px] leading-[16px] text-muted-foreground truncate">{subtitle}</div>}
        </div>
        <button type="button" onClick={() => setOpen(true)} aria-label="Цэс" className={roundBtn}><MenuIcon className="w-5 h-5" /></button>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={title} subtitle={subtitle}>
        <OrderCard>
          {menu.map((m) => <MenuRow key={m.label} icon={m.icon} label={m.label} sub={m.sub} onClick={() => { setOpen(false); m.onClick(); }} />)}
          {onHelp && <MenuRow icon={CircleHelp} label="Заавар" sub="Хэрхэн ашиглах вэ" onClick={() => { setOpen(false); onHelp(); }} />}
          {children}
          <MenuRow icon={Moon} label="Харанхуй горим" right={<Switch on={theme === "dark"} onChange={onToggleTheme} label="Харанхуй горим" />} />
        </OrderCard>
        <OrderCard>
          <MenuRow icon={LogOut} label="Гарах" danger chevron={false} onClick={() => { setOpen(false); onLogout(); }} />
        </OrderCard>
      </Sheet>
    </header>
  );
}
