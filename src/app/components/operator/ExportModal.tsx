import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import type { Order } from "../shared/types";
import { Field, fieldCls } from "../shared/Field";
import { OrderCard, OrderNotice, OrderRow, mainBtn } from "../shared/OrderCard";
import { Sheet } from "../shared/Sheet";
import { downloadOrdersCsv, ordersOnDate, summarize, todayYmd, ymd } from "../../lib/exportOrders";

function yesterdayYmd() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return ymd(d);
}

/** Нэг өдрийн захиалгыг Excel-д татах */
export function ExportModal({ open, orders, onClose }: { open: boolean; orders: Order[]; onClose: () => void }) {
  const today = todayYmd();
  const [date, setDate] = useState(today);
  const dayOrders = useMemo(() => (open ? ordersOnDate(orders, date) : []), [open, orders, date]);
  const stat = useMemo(() => summarize(dayOrders), [dayOrders]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Захиалгын тайлан"
      subtitle="Өдрөө сонгоод Excel файлаар татна"
      footer={
        <button type="button" onClick={() => downloadOrdersCsv(dayOrders, date)} disabled={stat.total === 0} className={`${mainBtn} ${stat.total ? "hv-next" : ""}`}>
          <Download className="w-[18px] h-[18px]" /> Excel татах
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Өдөр">
        {[{ label: "Өнөөдөр", value: today }, { label: "Өчигдөр", value: yesterdayYmd() }].map((p) => (
          <button key={p.value} type="button" aria-pressed={date === p.value} onClick={() => setDate(p.value)} className={`min-h-12 rounded-[14px] border text-[14px] leading-[18px] font-semibold transition-colors ${date === p.value ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border hover:bg-secondary/50"}`}>{p.label}</button>
        ))}
      </div>
      <Field label="Өөр өдөр">
        {(id) => <input id={id} type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className={fieldCls} />}
      </Field>
      <OrderCard>
        <OrderRow label="Захиалга" sub={stat.total ? `Хүргэгдсэн ${stat.delivered} · Цуцлагдсан ${stat.cancelled}` : undefined}>{stat.total}</OrderRow>
        <OrderRow label="Нийт дүн">{stat.revenue.toLocaleString()} ₮</OrderRow>
        {stat.total === 0 && <OrderNotice>Энэ өдөр захиалга бүртгэгдээгүй.</OrderNotice>}
      </OrderCard>
    </Sheet>
  );
}
