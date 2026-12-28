import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { Order } from "../shared/types";
import { Segment } from "../shared/Bars";
import { FlowIcon } from "../shared/FlowIcon";
import { SectionTitle } from "../shared/Menu";
import { OrderCard, mainBtn, quietBtn, softBtn, titleCls } from "../shared/OrderCard";
import { OrderListRow, RowAction } from "../shared/OrderListRow";
import { OrderScene } from "../shared/OrderScene";
import { StatusChip, turnOf } from "../shared/orderStatus";
import { useUndo } from "../shared/Undo";
import { groupByDay } from "../../lib/days";

const isActive = (o: Order) => !["хүргэгдсэн", "цуцлагдсан"].includes(o.status);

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
                  const turn = turnOf(o.status, "customer");
                  const mineToDo = turn.tone === "action";
                  return (
                    <OrderListRow
                      key={o.id}
                      order={o}
                      onOpen={() => onTrack(o.id)}
                      chip={<StatusChip tone={turn.tone}>{mineToDo ? "Таны ээлж" : turn.label}</StatusChip>}
                      action={mineToDo ? <RowAction onClick={() => onTrack(o.id)} next={o.id === nextId}>{turn.label}</RowAction>
                        : !isActive(o) && <button type="button" onClick={() => onRepeat(o)} className={softBtn}><RotateCcw className="w-3.5 h-3.5" /> Дахин захиалах</button>}
                    />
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
