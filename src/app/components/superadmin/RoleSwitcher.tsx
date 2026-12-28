import { useState } from "react";
import { ArrowLeft, ChevronDown, Eye, Headset, Repeat, Store, Truck, User, type LucideIcon } from "lucide-react";
import type { UserRole } from "../shared/types";
import type { CourierAccount, CustomerAccount, OperatorAccount } from "../shared/store";
import type { Partner } from "../customer/partners";
import { MenuRow } from "../shared/Menu";
import { OrderCard, mainBtn, titleCls } from "../shared/OrderCard";
import { Sheet, roundBtn } from "../shared/Sheet";
import { StatusChip } from "../shared/orderStatus";

interface RoleSwitcherProps {
  operatorAccounts: OperatorAccount[];
  courierAccounts: CourierAccount[];
  customerAccounts: CustomerAccount[];
  partners: Partner[];
  /** Одоо аль role-оор үзэж байгаа */
  currentRole?: UserRole;
  onClose: () => void;
  onEnter: (role: UserRole, id: string, name: string, phone: string) => void;
}

interface Choice { id: string; name: string; phone: string; hint?: string }
type ViewRole = "customer" | "courier" | "operator" | "partner";

const ROLES: { role: ViewRole; label: string; sub: string; icon: LucideIcon; demo: Choice }[] = [
  { role: "customer", label: "Захиалагч", sub: "Захиалах, төлөх, хянах", icon: User, demo: { id: "demo-customer", name: "Жишээ захиалагч", phone: "99000001" } },
  { role: "courier", label: "Хүргэгч", sub: "Санал авах, хүргэх, орлого", icon: Truck, demo: { id: "demo-courier", name: "Жишээ хүргэгч", phone: "99000002" } },
  { role: "operator", label: "Оператор", sub: "Үнэ тогтоох, хүргэгч томилох", icon: Headset, demo: { id: "demo-operator", name: "Жишээ оператор", phone: "99000003" } },
  { role: "partner", label: "Газар", sub: "Бараа, төлбөрийн QR", icon: Store, demo: { id: "demo-partner", name: "Жишээ газар", phone: "99000004" } },
];

/**
 * Супер админ бусдын дэлгэцийг тэдний нүдээр шалгах сонгогч. Жинхэнэ бүртгэл
 * сонговол тухайн хүний өгөгдөлтэй, жишээ сонговол хоосон дэлгэцийг харна.
 */
export function RoleSwitcher({ operatorAccounts, courierAccounts, customerAccounts, partners, currentRole, onClose, onEnter }: RoleSwitcherProps) {
  const [open, setOpen] = useState<ViewRole | null>(null);
  const choices: Record<ViewRole, Choice[]> = {
    customer: customerAccounts.slice(0, 12),
    courier: courierAccounts.filter((c) => c.active).slice(0, 12).map((c) => ({ id: c.id, name: c.name, phone: c.phone, hint: c.verified ? c.vehicle : `${c.vehicle}, шалгаагүй` })),
    operator: operatorAccounts.filter((o) => o.active),
    partner: partners.slice(0, 12).map((p) => ({ id: p.id, name: p.name, phone: p.phone ?? "", hint: p.category })),
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="max-w-[440px] mx-auto px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] space-y-[9px]">
        <button type="button" onClick={onClose} aria-label="Буцах" className={`${roundBtn} mb-3`}><ArrowLeft className="w-5 h-5" /></button>
        <h1 className={titleCls}>Хэний нүдээр үзэх вэ?</h1>
        <p className="pb-1 text-[14px] leading-[20px] text-muted-foreground">Дэлгэцийн захын «Админ» товчоор хүссэн үедээ буцна.</p>
        {ROLES.map((r) => {
          const expanded = open === r.role;
          return (
            <OrderCard key={r.role}>
              <MenuRow
                icon={r.icon}
                label={r.label}
                sub={r.sub}
                onClick={() => setOpen(expanded ? null : r.role)}
                right={<span className="shrink-0 flex items-center gap-2">{currentRole === r.role && <StatusChip tone="wait">Одоо</StatusChip>}<ChevronDown aria-hidden className={`w-4 h-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} /></span>}
              />
              {expanded && choices[r.role].map((c) => (
                <button key={c.id} type="button" onClick={() => onEnter(r.role, c.id, c.name, c.phone)} className="w-full min-h-[52px] px-3 py-2 text-left hover:bg-secondary/50 transition-colors">
                  <span className="block text-[14px] leading-[18px] font-semibold truncate">{c.name}</span>
                  <span className="block mt-0.5 text-[12px] leading-[16px] font-normal text-muted-foreground tabular">{[c.phone || "Дугааргүй", c.hint].filter(Boolean).join(" · ")}</span>
                </button>
              ))}
              {expanded && (
                <button type="button" onClick={() => onEnter(r.role, r.demo.id, r.demo.name, r.demo.phone)} className="w-full min-h-[52px] px-3 py-2 text-left hover:bg-secondary/50 transition-colors">
                  <span className="block text-[14px] leading-[18px] font-semibold text-primary">Жишээ дэлгэц үзэх</span>
                  <span className="block mt-0.5 text-[12px] leading-[16px] font-normal text-muted-foreground">Хоосон өгөгдөлтэй</span>
                </button>
              )}
            </OrderCard>
          );
        })}
      </div>
    </div>
  );
}

/** Бусдын нүдээр үзэж байхад дэлгэцийн захад үлдэх товч. Доод товчнуудыг халхлахгүй */
export function ViewAsBar({ label, onSwitch, onExit }: { label: string; onSwitch: () => void; onExit: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${label} үзэж байна. Админ руу буцах`}
        className="fixed right-0 top-[38%] z-[45] w-[50px] h-[54px] rounded-l-[16px] bg-[var(--pay)] text-white flex flex-col items-center justify-center gap-0.5 shadow-lg"
      >
        <Eye className="w-[18px] h-[18px] text-[var(--step-badge)]" />
        <span className="text-[10px] leading-[13px] font-bold">Админ</span>
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        z={100}
        title={label}
        subtitle="Та энэ хүний дэлгэцийг үзэж байна."
        footer={<button type="button" onClick={() => { setOpen(false); onExit(); }} className={mainBtn}><ArrowLeft className="w-5 h-5" /> Админ руу буцах</button>}
      >
        <OrderCard><MenuRow icon={Repeat} label="Өөр хүнээр үзэх" onClick={() => { setOpen(false); onSwitch(); }} /></OrderCard>
      </Sheet>
    </>
  );
}
