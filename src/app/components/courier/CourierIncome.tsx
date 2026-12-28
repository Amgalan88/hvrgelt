import type { Order } from "../shared/types";
import { FlowIcon } from "../shared/FlowIcon";
import { SectionTitle } from "../shared/Menu";
import { OrderCard, OrderRow, titleCls } from "../shared/OrderCard";
import { OrderScene } from "../shared/OrderScene";
import { PayBar } from "../shared/PayBar";
import { groupByDay } from "../../lib/days";
import { courierIncome } from "./income";

/** Дууссан хүргэлт, орлого өдрөөр */
export function CourierIncome({ orders, todayCount, todayIncome }: { orders: Order[]; todayCount: number; todayIncome: number }) {
  if (!orders.length) {
    return (
      <>
        <OrderScene kind="dropoff" />
        <h1 className={`${titleCls} pb-0.5`}>Дууссан хүргэлт алга</h1>
        <p className="text-[14px] leading-[20px] text-muted-foreground">Анхны хүргэлтээ дуусгамагц орлого тань энд өдрөөр харагдана.</p>
      </>
    );
  }
  return (
    <>
      <h1 className={`${titleCls} pb-0.5`}>Таны орлого</h1>
      <PayBar label="Өнөөдөр" amount={todayIncome} fallback="0 ₮" aside={{ label: "Хүргэсэн", icon: <FlowIcon name="check" />, value: todayCount }} />
      {groupByDay(orders).map((g) => (
        <section key={g.day} className="space-y-1.5 pt-2">
          <SectionTitle action={<span className="text-[14px] leading-[18px] font-bold text-primary tabular">{g.items.reduce((s, o) => s + courierIncome(o.price), 0).toLocaleString()} ₮</span>}>{g.day}</SectionTitle>
          <OrderCard>
            {g.items.map((o) => (
              <OrderRow
                key={o.id}
                n={1}
                state="done"
                label={o.deliveredAt ? `Хүргэсэн ${o.deliveredAt}` : "Хүргэсэн"}
                action={<span className="shrink-0 text-[14px] leading-[18px] font-bold tabular">{courierIncome(o.price).toLocaleString()} ₮</span>}
              >
                {o.toDetail || o.toAddress}
              </OrderRow>
            ))}
          </OrderCard>
        </section>
      ))}
    </>
  );
}
