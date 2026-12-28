import { useEffect, useRef, useState } from "react";
import { CheckCheck, ClipboardList, Download, MapPinned, Truck } from "lucide-react";
import type { CourierUser, Order } from "../shared/types";
import { Segment, TabBar } from "../shared/Bars";
import { useFirstVisitHelp, HelpModal } from "../shared/HelpGuide";
import { SectionTitle } from "../shared/Menu";
import { NotifyCard } from "../shared/NotifyCard";
import { OrderCard, quietBtn, softBtn, titleCls } from "../shared/OrderCard";
import { OrderFlags } from "../shared/OrderFacts";
import { OrderListRow, RowAction } from "../shared/OrderListRow";
import { OrderScene } from "../shared/OrderScene";
import { PushRow } from "../shared/PushToggle";
import { RoleHeader } from "../shared/RoleHeader";
import { useUndo } from "../shared/Undo";
import { useUser } from "../shared/UserContext";
import { StatusChip, turnOf } from "../shared/orderStatus";
import { useIsDesktop } from "../customer/useIsDesktop";
import { alertNewOrder } from "../../lib/alert";
import { byAssignPriority } from "../../lib/courierPresence";
import { groupByDay } from "../../lib/days";
import { agoText, distanceKm, isLatLng } from "../../lib/geo";
import { CourierMap, useCourierPresence } from "./CourierMap";
import { ExportModal } from "./ExportModal";
import { OrderPanel, type Candidate } from "./OrderPanel";

const OPERATOR_HELP_STEPS = [
  "«Хийх ажил» хэсэгт таны ээлжтэй захиалга л харагдана.",
  "«Үнэ тогтоох» дарж, захиалагчтай ярьсны дараа үнээ илгээнэ.",
  "Захиалагч үнээ зөвшөөрч төлбөрөө хиймэгц ойр хүргэгчдэд санал өөрөө очно.",
  "Хэн ч аваагүй бол «Хүргэгч томилох» дарж өөрөө сонгоно.",
  "Хүргэгчид хаана яваа нь «Хүргэгчид» хэсгийн газрын зурагт харагдана.",
];

interface OperatorAppProps {
  orders: Order[];
  couriers: CourierUser[];
  operatorId: string;
  operatorName: string;
  onSetPrice: (orderId: string, price: number) => void | Promise<void>;
  onAssign: (orderId: string, courierId: string, price?: number) => void | Promise<void>;
  onMarkPaid: (orderId: string, method: string) => void | Promise<void>;
  onCancelOrder: (orderId: string) => void | Promise<void>;
  onLogout: () => void;
  /** Мэдэгдэл асаах карт харуулах эсэх (role-оор үзэж байхад үгүй) */
  notify?: boolean;
}

type Tab = "todo" | "progress" | "couriers" | "done";

const HIDDEN_KEY = "hvrgelt_op_hidden_cancelled";
const time = (o: Order) => Date.parse(o.searchingSince ?? o.insertedAt ?? "") || 0;

export function OperatorApp({ orders, couriers, operatorId, operatorName, onSetPrice, onAssign, onMarkPaid, onCancelOrder, onLogout, notify = true }: OperatorAppProps) {
  const [tab, setTab] = useState<Tab>("todo");
  const [openId, setOpenId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useFirstVisitHelp("operator");
  const { theme, toggleTheme } = useUser();
  const { offerUndo } = useUndo();
  const presence = useCourierPresence(couriers, orders);
  // Том дэлгэцэд газрын зураг баруун талд үргэлж харагдана
  const wide = useIsDesktop(1024);

  /** Томилох жагсаалт — ажилд гарсан, авах цэгт ойр нь эхэнд */
  function assignable(order: Order): Candidate[] {
    const pickup = order.fromLat != null && order.fromLng != null ? { lat: order.fromLat, lng: order.fromLng } : null;
    return couriers
      .filter((c) => c.verified !== false && presence.has(c.id))
      .map((c) => {
        const p = presence.get(c.id)!;
        return { c, p, status: p.status, km: pickup && p.loc && p.fresh && isLatLng(p.loc) ? distanceKm(pickup, p.loc) : null };
      })
      .sort(byAssignPriority);
  }

  // Цуцлагдсаныг зөвхөн энэ төхөөрөмжийн жагсаалтаас нууна
  const [hidden, setHidden] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) || "[]")); }
    catch { return new Set(); }
  });
  function saveHidden(next: Set<string>) {
    setHidden(next);
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify([...next])); } catch { /* noop */ }
  }
  function hideCancelled(list: Order[]) {
    const prev = hidden;
    saveHidden(new Set([...hidden, ...list.map((o) => o.id)]));
    offerUndo(`${list.length} захиалга жагсаалтаас нуугдлаа`, () => saveHidden(prev));
  }

  // Яаралтай нь эхэнд, дараа нь удаан хүлээсэн нь
  const todo = orders.filter((o) => turnOf(o.status, "operator").tone === "action")
    .sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent) || time(a) - time(b));
  const waitingCustomer = orders.filter((o) => o.status === "үнэ батлах" || o.status === "төлбөр хүлээж байна");
  const onRoad = orders.filter((o) => o.status === "томилогдсон" || o.status === "авсан");
  const progress = waitingCustomer.length + onRoad.length;
  const done = orders.filter((o) => o.status === "хүргэгдсэн" || (o.status === "цуцлагдсан" && !hidden.has(o.id)));
  const cancelled = done.filter((o) => o.status === "цуцлагдсан");
  const working = [...presence.values()].filter((p) => p.status === "working").length;
  const busy = [...presence.values()].filter((p) => p.status === "busy").length;

  // Шинэ ажил ирэхэд дуут дохио (эхний ачаалалтад дуугарахгүй)
  const known = useRef<Set<string> | null>(null);
  const todoKey = todo.map((o) => o.id + o.status).join(",");
  useEffect(() => {
    const ids = new Set(todoKey ? todoKey.split(",") : []);
    const fresh = known.current && [...ids].some((id) => !known.current!.has(id));
    known.current = ids;
    if (fresh && notify) alertNewOrder();
  }, [todoKey, notify]);

  const view: Tab = wide && tab === "couriers" ? "todo" : tab;
  function show(next: Tab) {
    setTab(next);
    window.scrollTo({ top: 0 });
  }

  const row = (o: Order) => {
    const turn = turnOf(o.status, "operator");
    return (
      <OrderListRow
        key={o.id}
        order={o}
        onOpen={() => setOpenId(o.id)}
        chip={turn.tone === "action"
          ? <>{time(o) > 0 && <StatusChip tone="wait">{agoText(new Date(time(o)).toISOString())}</StatusChip>}<OrderFlags order={{ ...o, fragile: false, handToHand: false }} /></>
          : <><StatusChip tone={turn.tone}>{turn.label}</StatusChip>{o.courierName && <span className="text-[12px] leading-[16px] text-muted-foreground truncate">{o.courierName}</span>}</>}
        action={turn.tone === "action" && <RowAction next={o.id === todo[0]?.id} onClick={() => setOpenId(o.id)}>{turn.label}</RowAction>}
      />
    );
  };

  const map = (
    <>
      <div className="pb-0.5">
        <h1 className={titleCls}>Хүргэгчид</h1>
        <p className="mt-0.5 text-[14px] leading-[18px] text-muted-foreground">Ажилд гарсан {working} · Хүргэлттэй {busy}</p>
      </div>
      <CourierMap couriers={couriers} orders={orders} presence={presence} />
    </>
  );

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <RoleHeader
        title={operatorName}
        subtitle="Оператор"
        wide
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogout={onLogout}
        onHelp={() => setHelpOpen(true)}
        menu={[{ icon: Download, label: "Тайлан татах", sub: "Захиалгыг Excel файлаар", onClick: () => setExportOpen(true) }]}
      >
        <PushRow role="operator" userId={operatorId} sub="Шинэ захиалга орж ирэх бүрд" />
      </RoleHeader>

      <div className="max-w-2xl lg:max-w-5xl mx-auto px-6 pt-2 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8 lg:items-start">
        <main className="space-y-[9px]">
          {wide && (
            <div className="pb-2">
              <Segment
                label="Захиалга"
                value={view}
                onChange={show}
                items={[{ key: "todo", label: "Хийх ажил", badge: todo.length }, { key: "progress", label: "Явцад", badge: progress }, { key: "done", label: "Дууссан" }]}
              />
            </div>
          )}

          {view === "todo" && (todo.length === 0 ? (
            <>
              <OrderScene kind="price" className="max-w-[440px]" />
              <h1 className={`${titleCls} pb-0.5`} aria-live="polite">Одоо хийх ажил алга</h1>
              <p className="text-[14px] leading-[20px] text-muted-foreground">Та хүлээхэд болно. Шинэ захиалга ирмэгц дуугарч, энд гарч ирнэ.{progress > 0 && ` Явцад ${progress} захиалга байна.`}</p>
            </>
          ) : (
            <>
              <h1 className={`${titleCls} pb-0.5`} aria-live="polite">Танд {todo.length} ажил байна</h1>
              <OrderCard>{todo.map(row)}</OrderCard>
            </>
          ))}
          {view === "todo" && notify && <NotifyCard role="operator" userId={operatorId} hint={todo.length === 0} />}

          {view === "progress" && (
            <>
              <h1 className={`${titleCls} pb-0.5`}>{progress ? "Явцад байгаа" : "Явцад захиалга алга"}</h1>
              {!progress && <p className="text-[14px] leading-[20px] text-muted-foreground">Үнэ илгээсэн, хүргэгч томилсон захиалга энд харагдана.</p>}
              {onRoad.length > 0 && <section className="space-y-1.5"><SectionTitle>Хүргэгч дээр</SectionTitle><OrderCard>{onRoad.map(row)}</OrderCard></section>}
              {waitingCustomer.length > 0 && <section className="space-y-1.5 pt-2"><SectionTitle>Захиалагчийг хүлээж байна</SectionTitle><OrderCard>{waitingCustomer.map(row)}</OrderCard></section>}
            </>
          )}

          {view === "done" && (
            <>
              <div className="flex items-center justify-between gap-3 pb-0.5">
                <h1 className={titleCls}>{done.length ? "Дууссан" : "Дууссан захиалга алга"}</h1>
                {done.length > 0 && <button type="button" onClick={() => setExportOpen(true)} className={softBtn}><Download className="w-4 h-4" /> Excel</button>}
              </div>
              {groupByDay(done).map((g) => (
                <section key={g.day} className="space-y-1.5 pb-2">
                  <SectionTitle>{g.day}</SectionTitle>
                  <OrderCard>{g.items.map(row)}</OrderCard>
                </section>
              ))}
              {cancelled.length > 0 && <button type="button" onClick={() => hideCancelled(cancelled)} className={quietBtn}>Цуцлагдсаныг нуух</button>}
            </>
          )}

          {view === "couriers" && map}
        </main>

        {wide && <aside className="space-y-[9px]">{map}</aside>}
      </div>

      {!wide && (
        <TabBar
          value={tab}
          onChange={show}
          items={[
            { key: "todo", label: "Хийх ажил", icon: ClipboardList, badge: todo.length },
            { key: "progress", label: "Явцад", icon: Truck },
            { key: "couriers", label: "Хүргэгчид", icon: MapPinned },
            { key: "done", label: "Дууссан", icon: CheckCheck },
          ]}
        />
      )}

      <OrderPanel
        order={orders.find((o) => o.id === openId) ?? null}
        candidates={(() => { const o = orders.find((x) => x.id === openId); return o?.status === "жолооч хайж байна" ? assignable(o) : []; })()}
        onClose={() => setOpenId(null)}
        onSetPrice={onSetPrice}
        onAssign={onAssign}
        onMarkPaid={onMarkPaid}
        onCancel={onCancelOrder}
      />
      <ExportModal open={exportOpen} orders={orders} onClose={() => setExportOpen(false)} />
      <HelpModal open={helpOpen} title="Хэрхэн ажиллах вэ?" steps={OPERATOR_HELP_STEPS} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
