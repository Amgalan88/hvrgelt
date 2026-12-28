import { useRef, useState } from "react";
import { Bike, Phone } from "lucide-react";
import type { CourierUser, Order } from "../shared/types";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { FlowIcon } from "../shared/FlowIcon";
import { SectionTitle } from "../shared/Menu";
import { OrderCard, OrderNotice, OrderRow, RowNumber, mainBtn, quietBtn, softBtn } from "../shared/OrderCard";
import { AddressRows, OrderFacts } from "../shared/OrderFacts";
import { RowAction } from "../shared/OrderListRow";
import { DeliveryTimer } from "../shared/PayBar";
import { Sheet } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import { turnOf } from "../shared/orderStatus";
import { PRESENCE_LABEL, type Presence } from "../../lib/courierPresence";
import { routeUrl } from "../../lib/geo";
import { roadKm } from "../../lib/pricing";
import { VEHICLE_ICON } from "../../lib/vehicles";
import { seenText } from "./CourierMap";

/** Операторын тогтоох доод үнэ (store-той ижил) */
const MIN_PRICE = 5000;
const QUICK_PRICES = [5000, 7000, 10000, 15000];

export interface Candidate { c: CourierUser; p: Presence; km: number | null }

interface OrderPanelProps {
  order: Order | null;
  candidates: Candidate[];
  onClose: () => void;
  onSetPrice: (orderId: string, price: number) => void | Promise<void>;
  onAssign: (orderId: string, courierId: string) => void | Promise<void>;
  onMarkPaid: (orderId: string, method: string) => void | Promise<void>;
  onCancel: (orderId: string) => void | Promise<void>;
}

/** Нэг захиалга: хийх ажил нь дээр эсвэл доод ирмэгт, мэдээлэл нь голд */
export function OrderPanel(p: OrderPanelProps) {
  // Хаагдах хөдөлгөөний үед агуулга алга болохгүй
  const last = useRef<Pick<OrderPanelProps, "order" | "candidates">>({ order: null, candidates: [] });
  if (p.order) last.current = { order: p.order, candidates: p.candidates };
  const { order, candidates } = last.current;
  if (!order) return null;
  return <Panel key={order.id} {...p} order={order} candidates={candidates} open={!!p.order} />;
}

function Panel({ order: o, open, candidates, onClose, onSetPrice, onAssign, onMarkPaid, onCancel }: Omit<OrderPanelProps, "order"> & { order: Order; open: boolean }) {
  const [price, setPrice] = useState(o.price > 0 ? o.price : MIN_PRICE);
  /** Үнээ нэг удаа ч гэсэн сонгосон */
  const [priced, setPriced] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [asking, setAsking] = useState<"paid" | "cancel" | null>(null);
  const [error, setError] = useState("");

  async function run(key: string, job: () => void | Promise<void>, close = true) {
    if (busy) return;
    setBusy(key);
    setError("");
    try {
      await job();
      if (close) onClose();
    } catch {
      setError("Хадгалж чадсангүй. Дахин оролдоно уу.");
    } finally {
      setBusy(null);
    }
  }

  const from = o.fromLat != null ? { lat: o.fromLat, lng: o.fromLng! } : null;
  const to = o.toLat != null ? { lat: o.toLat, lng: o.toLng! } : null;
  const searching = o.status === "жолооч хайж байна";
  const paid = searching || o.status === "томилогдсон" || o.status === "авсан";
  // Төлбөр ороогүй захиалгыг л цуцална
  const canCancel = o.status === "шинэ" || o.status === "үнэ батлах" || o.status === "төлбөр хүлээж байна";
  const low = price < MIN_PRICE;

  const footer = o.status === "шинэ" ? (
    <form className="space-y-2.5" onSubmit={(e) => { e.preventDefault(); if (!low) void run("price", () => onSetPrice(o.id, price)); }}>
      <div className="flex items-end justify-between gap-3">
        <label htmlFor="op-price" className="text-[12px] leading-[15px] font-medium text-[var(--pay-muted)] pb-3">Хүргэлтийн үнэ<br />{low && price > 0 ? <span className="font-bold text-lime">Доод тал нь {MIN_PRICE.toLocaleString()} ₮</span> : "Ярьж тохирсноо бичнэ"}</label>
        <span className={`shrink-0 flex items-center gap-1.5 w-[168px] h-[51px] px-3.5 rounded-[14px] bg-white/10 text-[24px] leading-[30px] tracking-[-0.03em] font-bold ${priced ? "" : "hv-next hv-next-field"}`}>
          <input
            id="op-price"
            inputMode="numeric"
            autoComplete="off"
            value={price ? price.toLocaleString() : ""}
            onFocus={(e) => e.target.select()}
            onChange={(e) => { setPrice(Number(e.target.value.replace(/\D/g, "").slice(0, 7))); setPriced(true); }}
            className="min-w-0 flex-1 bg-transparent text-right text-[24px] leading-[30px] font-bold tabular focus:outline-none"
          />
          ₮
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {QUICK_PRICES.map((q) => (
          <button key={q} type="button" aria-pressed={priced && price === q} onClick={() => { setPrice(q); setPriced(true); }} className={`min-h-11 rounded-[12px] text-[13px] leading-[17px] font-bold tabular transition-colors ${priced && price === q ? "bg-white text-[var(--pay)]" : "bg-white/10 hover:bg-white/20"}`}>{q.toLocaleString()}</button>
        ))}
      </div>
      <button type="submit" disabled={low || busy !== null} className={`${mainBtn} ${priced && !low ? "hv-next" : ""}`}>
        {busy === "price" ? <Spinner className="w-5 h-5" /> : <>Үнэ илгээх <FlowIcon name="arrow" /></>}
      </button>
    </form>
  ) : o.status === "төлбөр хүлээж байна" ? (
    <button type="button" onClick={() => setAsking("paid")} disabled={busy !== null} className={mainBtn}>
      {busy === "paid" ? <Spinner className="w-5 h-5" /> : "Төлбөр орсныг баталгаажуулах"}
    </button>
  ) : undefined;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title={turnOf(o.status, "operator").label}
      subtitle={[o.price > 0 && `${o.price.toLocaleString()} ₮`, `Ирсэн ${o.createdAt}`].filter(Boolean).join(" · ")}
      darkFooter={o.status === "шинэ"}
      footer={footer}
    >
      {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}

      <OrderCard>
        <AddressRows order={o} />
        {(from || to) && (
          <OrderRow label="Зам" action={<a href={routeUrl(from, to, o.fromDetail || o.fromAddress, o.toDetail || o.toAddress)} target="_blank" rel="noreferrer" className={softBtn}>Google Maps</a>}>
            {from && to ? `${roadKm(from, to).toFixed(1)} км орчим` : "Нэг цэг нь заагаагүй"}
          </OrderRow>
        )}
        {o.status === "үнэ батлах" && <OrderNotice title="Захиалагчийн ээлж">{o.price.toLocaleString()} ₮ үнийг зөвшөөрөхийг хүлээж байна.</OrderNotice>}
        {o.status === "төлбөр хүлээж байна" && <OrderNotice title="Захиалагчийн ээлж">Төлбөр орвол өөрөө баталгаажна. Дансаар шилжүүлсэн бол та доор баталгаажуулна.</OrderNotice>}
        {searching && <OrderNotice title={o.paidAt ? `Төлбөр орсон ${o.paidAt}` : "Төлбөр орсон"}>Ойр хүргэгчдэд санал очсон. Хэн ч аваагүй бол та доороос томилно.</OrderNotice>}
        {o.status === "хүргэгдсэн" && <OrderNotice title="Хүргэгдсэн">{o.deliveredAt ? `${o.deliveredAt}-д хүлээлгэж өгсөн.` : "Амжилттай хүлээлгэж өгсөн."}</OrderNotice>}
      </OrderCard>

      {searching && (
        <section className="space-y-1.5 pt-1">
          <SectionTitle>Хүргэгч томилох</SectionTitle>
          <OrderCard>
            {candidates.length === 0 && <OrderNotice>Баталгаажсан хүргэгч алга.</OrderNotice>}
            {candidates.map(({ c, p, km }, i) => (
              <OrderRow
                key={c.id}
                n={VEHICLE_ICON[c.vehicle] ?? <Bike className="w-3.5 h-3.5" />}
                label={PRESENCE_LABEL[p.status]}
                sub={[km != null && `Авах цэгээс ${km.toFixed(1)} км`, p.loc ? seenText(p) : "байршилгүй"].filter(Boolean).join(" · ")}
                action={busy === c.id ? <span className="shrink-0 w-[86px] flex justify-center"><Spinner className="w-5 h-5" /></span>
                  : p.status === "working" ? <RowAction next={i === 0} onClick={() => void run(c.id, () => onAssign(o.id, c.id))}>Томилох</RowAction>
                  : <button type="button" disabled={busy !== null} onClick={() => void run(c.id, () => onAssign(o.id, c.id))} className={softBtn}>Томилох</button>}
              >
                {c.name}
              </OrderRow>
            ))}
          </OrderCard>
        </section>
      )}

      <OrderCard>
        {o.courierName && (
          <OrderRow
            label="Хүргэгч"
            sub={[o.courierPhone, o.pickedUpAt ? `ачаагаа ${o.pickedUpAt}-д авсан` : o.eta && `ойролцоогоор ${o.eta}-д очно`].filter(Boolean).join(" · ")}
            action={o.courierPhone && <a href={`tel:${o.courierPhone}`} className={softBtn}><Phone className="w-4 h-4" /> Залгах</a>}
          >
            {o.courierName}
          </OrderRow>
        )}
        <OrderRow label="Захиалагч" sub={o.customerPhone} action={<a href={`tel:${o.customerPhone}`} className={softBtn}><Phone className="w-4 h-4" /> Залгах</a>}>{o.customerName}</OrderRow>
        {paid && o.searchingSince && (
          <div className="flex items-center gap-2 px-3 py-[11px]">
            <RowNumber small n={<FlowIcon name="clock" />} />
            <p className="flex-1 text-[14px] leading-[18px] font-semibold">Төлснөөс хойш</p>
            <p className="text-[14px] leading-[18px] font-bold"><DeliveryTimer since={o.searchingSince} /></p>
          </div>
        )}
        <OrderFacts order={o} />
      </OrderCard>

      {canCancel && <button type="button" onClick={() => setAsking("cancel")} disabled={busy !== null} className={`${quietBtn} hover:text-destructive`}>Захиалга цуцлах</button>}

      <ConfirmDialog
        open={asking === "paid"}
        title="Төлбөр орсон уу?"
        body={`${o.price.toLocaleString()} ₮ дансанд орсныг шалгасан бол баталгаажуулна уу. Дараа нь хүргэгч хайж эхэлнэ.`}
        confirmLabel="Тийм, орсон"
        cancelLabel="Үгүй"
        destructive={false}
        onConfirm={() => void run("paid", () => onMarkPaid(o.id, "гар аргаар"), false)}
        onClose={() => setAsking(null)}
      />
      <ConfirmDialog
        open={asking === "cancel"}
        title="Захиалга цуцлах уу?"
        body={`${o.customerName} захиалга нь цуцлагдсаныг апп дээрээ харна. Буцаах боломжгүй.`}
        confirmLabel="Тийм, цуцлах"
        cancelLabel="Үгүй"
        onConfirm={() => void run("cancel", () => onCancel(o.id))}
        onClose={() => setAsking(null)}
      />
    </Sheet>
  );
}
