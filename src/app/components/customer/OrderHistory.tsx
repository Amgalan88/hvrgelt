import { useState } from "react";
import { ChevronRight, RotateCcw } from "lucide-react";
import type { Order } from "../shared/types";
import { Segment } from "../shared/Bars";
import { FlowIcon } from "../shared/FlowIcon";
import { SectionTitle } from "../shared/Menu";
import { OrderCard, RowNumber, mainBtn, quietBtn, softBtn, titleCls } from "../shared/OrderCard";
import { OrderScene } from "../shared/OrderScene";
import { StatusChip, turnOf } from "../shared/orderStatus";
import { useUndo } from "../shared/Undo";
import { serviceIcon } from "./serviceIcons";

const isActive = (o: Order) => !["хүргэгдсэн", "цуцлагдсан"].includes(o.status);

/** "Өнөөдөр", "Өчигдөр", "10-р сарын 12" */
export function dayLabel(iso?: string): string {
  if (!iso) return "Өмнө";
  const d = new Date(iso);
  const today = new Date();
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(today) - start(d)) / 86400000);
  if (diff === 0) return "Өнөөдөр";
  if (diff === 1) return "Өчигдөр";
  const md = `${d.getMonth() + 1}-р сарын ${d.getDate()}`;
  return d.getFullYear() === today.getFullYear() ? md : `${d.getFullYear()} оны ${md}`;
}

/** Өдрөөр бүлэглэнэ (шинэ нь эхэнд) */
export function groupByDay(list: Order[]): { day: string; items: Order[] }[] {
  const groups: { day: string; items: Order[] }[] = [];
  for (const o of list) {
    const day = dayLabel(o.insertedAt);
    const g = groups.find((x) => x.day === day);
    if (g) g.items.push(o);
    else groups.push({ day, items: [o] });
  }
  return groups;
}

interface OrderHistoryProps {
  orders: Order[];
  userId: string;
  onTrack: (orderId: string) => void;
  /** Хүргэгдсэн захиалгыг ижил хаяг, үйлчилгээгээр дахин захиална */
  onRepeat: (order: Order) => void;
  onNew: () => void;
}

export function OrderHistory({ orders, userId, onTrack, onRepeat, onNew }: OrderHistoryProps) {
  const { offerUndo } = useUndo();
  // Нуусан захиалга зөвхөн энэ төхөөрөмжийн жагсаалтаас алга болно, DB-ээс устахгүй
  const HIDDEN_KEY = "hvrgelt_hidden_orders_" + userId;
  const [hidden, setHidden] = useState<Set<string>>(() => {
    try {
      return new Set<string>(JSON.parse(localStorage.getItem(HIDDEN_KEY) || "[]"));
    } catch {
      return new Set<string>();
    }
  });

  function saveHidden(next: Set<string>) {
    setHidden(next);
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify([...next])); } catch { /* noop */ }
  }

  const mine = orders.filter((o) => o.customerId === userId && !hidden.has(o.id));
  const active = mine.filter(isActive);
  const past = mine.filter((o) => !isActive(o));
  const [seg, setSeg] = useState<"active" | "past">(() => (active.length > 0 || past.length === 0 ? "active" : "past"));
  const list = seg === "active" ? active : past;
  // Таны хийх ажилтай эхний захиалга
  const nextId = active.find((o) => turnOf(o.status, "customer").tone === "action")?.id;

  function clearPast() {
    const prev = hidden;
    const next = new Set(hidden);
    past.forEach((o) => next.add(o.id));
    saveHidden(next);
    offerUndo(`${past.length} захиалга жагсаалтаас нуугдлаа`, () => saveHidden(prev));
  }

  return (
    <div className="space-y-3">
      <Segment
        label="Захиалга"
        value={seg}
        onChange={setSeg}
        items={[{ key: "active", label: "Идэвхтэй", badge: active.length }, { key: "past", label: "Дууссан", badge: past.length }]}
      />

      {list.length === 0 ? (
        <div className="space-y-[9px]">
          <OrderScene kind="dropoff" />
          <h2 className={titleCls}>{seg === "active" ? "Идэвхтэй захиалга алга" : "Дууссан захиалга алга"}</h2>
          <p className="text-[14px] leading-[20px] text-muted-foreground">Хаягаа бичээд, ачаагаа сонгоход хүргэгч ирж авна.</p>
          <button type="button" onClick={onNew} className={`${mainBtn} hv-next`}>Захиалга өгөх <FlowIcon name="arrow" /></button>
        </div>
      ) : (
        <>
          {groupByDay(list).map((g) => (
            <section key={g.day} className="space-y-1.5">
              <SectionTitle>{g.day}</SectionTitle>
              <OrderCard>
                {g.items.map((o) => {
                  const Icon = serviceIcon(o.serviceId);
                  const turn = turnOf(o.status, "customer");
                  return (
                    <div key={o.id} className="px-3 py-[11px] space-y-2.5 hover:bg-secondary/40 transition-colors">
                      <button type="button" onClick={() => onTrack(o.id)} className="w-full flex items-center gap-2.5 text-left">
                        <RowNumber n={<Icon className="w-4 h-4" strokeWidth={2} />} />
                        <span className="min-w-0 flex-1 space-y-0.5">
                          <span className="block text-[14px] leading-[18px] font-semibold truncate">{o.toDetail || o.toAddress}</span>
                          <span className="block text-[12px] leading-[16px] font-normal text-muted-foreground truncate">{o.fromDetail || o.fromAddress}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          {o.price > 0 && <span className="block text-[14px] leading-[18px] font-bold tabular">{o.price.toLocaleString()} ₮</span>}
                          <span className="block text-[12px] leading-[16px] font-normal text-muted-foreground tabular">{o.createdAt}</span>
                        </span>
                        <ChevronRight aria-hidden className="shrink-0 -mr-1 w-4 h-4 text-muted-foreground" />
                      </button>
                      <div className="flex items-center justify-between gap-2 pl-[38px]">
                        <StatusChip tone={turn.tone}>{turn.tone === "action" ? "Таны ээлж" : turn.label}</StatusChip>
                        {turn.tone === "action" && (
                          <button type="button" onClick={() => onTrack(o.id)} className={`shrink-0 min-h-11 px-3.5 rounded-[12px] bg-primary text-primary-foreground text-[13px] leading-[17px] font-bold ${o.id === nextId ? "hv-next" : ""}`}>{turn.label}</button>
                        )}
                        {!isActive(o) && (
                          <button type="button" onClick={() => onRepeat(o)} className={softBtn}><RotateCcw className="w-3.5 h-3.5" /> Дахин захиалах</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </OrderCard>
            </section>
          ))}
          {seg === "past" && <button type="button" onClick={clearPast} className={quietBtn}>Жагсаалтыг цэвэрлэх</button>}
        </>
      )}
    </div>
  );
}
