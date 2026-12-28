import { useEffect, useRef, useState } from "react";
import { ClipboardList, MapPin, Settings, Users } from "lucide-react";
import type { Partner } from "../customer/partners";
import { useIsDesktop } from "../customer/useIsDesktop";
import { Segment, TabBar } from "../shared/Bars";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { HelpModal, useFirstVisitHelp } from "../shared/HelpGuide";
import { PushRow } from "../shared/PushToggle";
import { RoleHeader } from "../shared/RoleHeader";
import type { CourierAccount, CustomerAccount, OperatorAccount } from "../shared/store";
import { useUser } from "../shared/UserContext";
import { alertNewOrder } from "../../lib/alert";
import type { Tariff } from "../../lib/pricing";
import { AccountForm, type AccountData, type AccountTarget } from "./AccountForm";
import { AdminHome, type FeedbackItem } from "./AdminHome";
import { AdminPartners } from "./AdminPartners";
import { AdminPeople, PersonPanel, isPending, type PeopleSeg, type Person } from "./AdminPeople";
import { AdminSettings } from "./AdminSettings";

const ADMIN_HELP_STEPS = [
  "«Хийх ажил» хэсэгт таны шийдэх зүйл л харагдана.",
  "Шинэ хүргэгчийн баримтыг томруулж үзээд «Баталгаажуулах» дарна. Дараа нь тэр хүн захиалга авч эхэлнэ.",
  "«Хүмүүс» хэсэгт оператор, хүргэгч нэмж, нууц үгийг нь тохируулна.",
  "«Газрууд» хэсэгт газрын зурагт цэгийг нь заавал үнэ шууд бодогдоно.",
  "«Тохиргоо» хэсэгт захиалга авах эсэх, үнэ, дансаа өөрчилнө.",
];

interface SuperadminAppProps {
  operatorAccounts: OperatorAccount[];
  courierAccounts: CourierAccount[];
  customerAccounts: CustomerAccount[];
  partners: Partner[];
  onAddOperator: (data: { name: string; username: string; password: string; phone: string }) => void | Promise<void>;
  onUpdateOperator: (id: string, data: Partial<Omit<OperatorAccount, "id">>) => void | Promise<void>;
  onDeleteOperator: (id: string) => void | Promise<void>;
  onAddCourier: (data: AccountData) => void | Promise<void>;
  onUpdateCourier: (id: string, data: Partial<Omit<CourierAccount, "id">>) => void | Promise<void>;
  onDeleteCourier: (id: string) => void | Promise<void>;
  onResetCustomerAuth: (id: string) => void | Promise<void>;
  onVerifyCourier: (id: string, verified: boolean) => void | Promise<void>;
  onAddPartner: (data: Omit<Partner, "id">) => void | Promise<void>;
  onUpdatePartner: (id: string, data: Partial<Omit<Partner, "id">>) => void | Promise<void>;
  onDeletePartner: (id: string) => void | Promise<void>;
  /** Газрын байршлыг газрын зураг дээр заана — хаяг хайлтад байршилтай гарна */
  onSetPartnerLocation: (id: string, pos: { lat: number; lng: number } | null) => Promise<void>;
  onUpdatePartnerAccess: (id: string, data: { phone?: string; authKey?: string; paymentQrUrl?: string }) => Promise<void>;
  feedback: FeedbackItem[];
  onHandleFeedback: (id: string, handled: boolean) => void | Promise<void>;
  bankInfo: string;
  onUpdateBankInfo: (value: string) => void | Promise<void>;
  /** Байршлаар шууд үнэ бодох тариф */
  tariff: Tariff;
  onUpdateTariff: (t: Tariff) => Promise<void>;
  /** Захиалга авч байгаа эсэх */
  ordersOpen: boolean;
  onSetOrdersOpen: (open: boolean) => Promise<void>;
  /** Бусад role-ын дэлгэцийг шалгах сонгогчийг нээнэ */
  onViewAs: () => void;
  onLogout: () => void;
}

type Tab = "todo" | "people" | "partners" | "settings";

export function SuperadminApp(p: SuperadminAppProps) {
  const { theme, toggleTheme } = useUser();
  const [tab, setTab] = useState<Tab>("todo");
  const [seg, setSeg] = useState<PeopleSeg>("couriers");
  const [open, setOpen] = useState<{ kind: Person["kind"]; id: string } | null>(null);
  const [adding, setAdding] = useState<AccountTarget | null>(null);
  const [askOrders, setAskOrders] = useState<boolean | null>(null);
  const [ordersError, setOrdersError] = useState("");
  const [helpOpen, setHelpOpen] = useFirstVisitHelp("superadmin");
  const wide = useIsDesktop(1024);

  // Апп нээлттэй байхад шинэ хүргэгч шалгалтад орж ирвэл дуут дохио
  const pending = p.courierAccounts.filter(isPending).length;
  const prevPending = useRef<number | null>(null);
  useEffect(() => {
    if (prevPending.current !== null && pending > prevPending.current) alertNewOrder();
    prevPending.current = pending;
  }, [pending]);

  const todo = pending + p.feedback.filter((f) => !f.handled).length + (p.ordersOpen ? 0 : 1);
  function show(next: Tab) {
    setTab(next);
    window.scrollTo({ top: 0 });
  }

  // Нээлттэй цонх серверийн шинэ мэдээллийг дагаж шинэчлэгдэнэ
  const person: Person | null = (() => {
    if (!open) return null;
    if (open.kind === "courier") { const item = p.courierAccounts.find((x) => x.id === open.id); return item ? { kind: "courier", item } : null; }
    if (open.kind === "operator") { const item = p.operatorAccounts.find((x) => x.id === open.id); return item ? { kind: "operator", item } : null; }
    const item = p.customerAccounts.find((x) => x.id === open.id);
    return item ? { kind: "customer", item } : null;
  })();

  function saveAccount(target: AccountTarget, data: Partial<AccountData>) {
    if (target.kind === "operator") {
      const { vehicle: _vehicle, ...rest } = data;
      return target.item ? p.onUpdateOperator(target.item.id, rest) : p.onAddOperator(rest as AccountData);
    }
    return target.item ? p.onUpdateCourier(target.item.id, data) : p.onAddCourier(data as AccountData);
  }

  async function setOrders(next: boolean) {
    setOrdersError("");
    try {
      await p.onSetOrdersOpen(next);
    } catch {
      setOrdersError("Хадгалж чадсангүй. Дахин оролдоно уу.");
    }
  }

  const tabs = [
    { key: "todo" as Tab, label: "Хийх ажил", icon: ClipboardList, badge: todo },
    { key: "people" as Tab, label: "Хүмүүс", icon: Users },
    { key: "partners" as Tab, label: "Газрууд", icon: MapPin },
    { key: "settings" as Tab, label: "Тохиргоо", icon: Settings },
  ];

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <RoleHeader title="Супер админ" subtitle="Удирдлага" wide theme={theme} onToggleTheme={toggleTheme} onLogout={p.onLogout} onHelp={() => setHelpOpen(true)}>
        <PushRow role="superadmin" userId="superadmin" sub="Шинэ хүргэгч баримтаа оруулах бүрд" />
      </RoleHeader>

      <div className="max-w-2xl lg:max-w-5xl mx-auto px-6 pt-2 pb-[calc(7rem+env(safe-area-inset-bottom))]">
        {wide && <div className="pb-4"><Segment label="Удирдлага" value={tab} onChange={show} items={tabs} /></div>}
        <main className="space-y-[9px] lg:max-w-2xl lg:mx-auto">
          {ordersError && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{ordersError}</p>}
          {tab === "todo" && (
            <AdminHome
              couriers={p.courierAccounts}
              feedback={p.feedback}
              ordersOpen={p.ordersOpen}
              onOpenCourier={(c) => setOpen({ kind: "courier", id: c.id })}
              onOpenOrders={() => setAskOrders(true)}
              onHandleFeedback={p.onHandleFeedback}
            />
          )}
          {tab === "people" && (
            <AdminPeople
              seg={seg}
              onSeg={setSeg}
              operators={p.operatorAccounts}
              couriers={p.courierAccounts}
              customers={p.customerAccounts}
              onOpen={(x) => setOpen({ kind: x.kind, id: x.item.id })}
              onAdd={(kind) => setAdding({ kind })}
            />
          )}
          {tab === "partners" && (
            <AdminPartners
              partners={p.partners}
              onAdd={p.onAddPartner}
              onUpdate={p.onUpdatePartner}
              onDelete={p.onDeletePartner}
              onSetLocation={p.onSetPartnerLocation}
              onSaveAccess={p.onUpdatePartnerAccess}
            />
          )}
          {tab === "settings" && (
            <AdminSettings
              ordersOpen={p.ordersOpen}
              onSetOrdersOpen={setAskOrders}
              tariff={p.tariff}
              onUpdateTariff={p.onUpdateTariff}
              bankInfo={p.bankInfo}
              onUpdateBankInfo={p.onUpdateBankInfo}
              onViewAs={p.onViewAs}
            />
          )}
        </main>
      </div>

      {!wide && <TabBar value={tab} onChange={show} items={tabs} />}

      <PersonPanel
        person={person}
        onClose={() => setOpen(null)}
        onVerifyCourier={p.onVerifyCourier}
        onSetActive={(kind, id, active) => (kind === "operator" ? p.onUpdateOperator(id, { active }) : p.onUpdateCourier(id, { active }))}
        onSaveAccount={saveAccount}
        onDelete={(kind, id) => (kind === "operator" ? p.onDeleteOperator(id) : p.onDeleteCourier(id))}
        onResetCustomer={p.onResetCustomerAuth}
      />
      <AccountForm target={adding} onSave={saveAccount} onClose={() => setAdding(null)} />
      <ConfirmDialog
        open={askOrders !== null}
        title={askOrders ? "Захиалга нээх үү?" : "Захиалга хаах уу?"}
        body={askOrders ? "Захиалагчид шууд захиалга өгч эхэлнэ." : "Захиалагч шинэ захиалга өгч чадахгүй. Явж байгаа хүргэлтэд нөлөөлөхгүй."}
        confirmLabel={askOrders ? "Нээх" : "Хаах"}
        cancelLabel="Болих"
        destructive={!askOrders}
        onConfirm={() => { if (askOrders !== null) void setOrders(askOrders); }}
        onClose={() => setAskOrders(null)}
      />
      <HelpModal open={helpOpen} title="Хэрхэн удирдах вэ?" steps={ADMIN_HELP_STEPS} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
