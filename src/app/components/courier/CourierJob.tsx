import { useState } from "react";
import { Navigation, Phone } from "lucide-react";
import type { Order } from "../shared/types";
import { BottomBar } from "../shared/Bars";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { FlowIcon } from "../shared/FlowIcon";
import { SectionTitle } from "../shared/Menu";
import { OrderCard, OrderRow, darkBtn, mainBtn, softBtn, titleCls } from "../shared/OrderCard";
import { AddressRows, OrderFacts } from "../shared/OrderFacts";
import { OrderScene } from "../shared/OrderScene";
import { DeliveryTimer } from "../shared/PayBar";
import { StepPills } from "../shared/StepPills";
import { navigateUrl } from "../../lib/geo";
import { courierIncome } from "./income";
import { LocationRow } from "./CourierIdle";
import type { SharingState } from "./useLocationSharing";

const STEPS = ["Хүлээн авах", "Ачаа авах", "Хүргэх"] as const;

interface CourierJobProps {
  order: Order;
  /** Явж буй бусад хүргэлт */
  others: Order[];
  onOpen: (orderId: string) => void;
  /** Захиалагчийн утас зөвхөн хүлээн авсны дараа харагдана */
  accepted: boolean;
  onAccept: () => void;
  onPickup: () => void;
  onDeliver: () => void;
  sharing: { state: SharingState; retry: () => void } | null;
}

/** Гар дээрх хүргэлт: яг одоо хаашаа явж, юу дарахыг нэг дэлгэцэд */
export function CourierJob({ order, others, onOpen, accepted, onAccept, onPickup, onDeliver, sharing }: CourierJobProps) {
  const picked = order.status === "авсан";
  const step = picked ? 2 : accepted ? 1 : 0;
  // Эхлээд зам заалгаж, дараа нь ачаагаа авсан, өгснөө дарна
  const leg = `${order.id}:${order.status}`;
  const [routed, setRouted] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const income = courierIncome(order.price);
  const broken = sharing?.state === "denied" || sharing?.state === "error" || sharing?.state === "unsupported";
  const route = picked
    ? navigateUrl(order.toLat != null ? { lat: order.toLat, lng: order.toLng! } : null, order.toDetail || order.toAddress)
    : navigateUrl(order.fromLat != null ? { lat: order.fromLat, lng: order.fromLng! } : null, order.fromDetail || order.fromAddress);

  return (
    <>
      <StepPills steps={STEPS} current={step} label="Хүргэлтийн шат" />
      <OrderScene kind={picked ? "dropoff" : "pickup"} />
      <h1 className={`${titleCls} pb-0.5`} aria-live="polite">{picked ? "Хаягт нь хүргэнэ үү" : accepted ? "Ачаагаа авна уу" : "Танд захиалга ирлээ"}</h1>
      <OrderCard>
        <AddressRows order={order} at={picked ? "to" : "from"} />
        <OrderRow
          label="Захиалагч"
          sub={accepted ? <span className="tabular">{order.customerPhone}</span> : "Хүлээн авсны дараа утас нь харагдана"}
          action={accepted && <a href={`tel:${order.customerPhone}`} className={softBtn}><Phone className="w-4 h-4" /> Залгах</a>}
        >
          {order.customerName}
        </OrderRow>
        <OrderFacts order={order} />
        {broken && sharing && <LocationRow state={sharing.state} onRetry={sharing.retry} />}
      </OrderCard>

      {others.length > 0 && (
        <section className="space-y-1.5 pt-2">
          <SectionTitle>Бусад хүргэлт</SectionTitle>
          <OrderCard>
            {others.map((o) => (
              <OrderRow
                key={o.id}
                label={o.status === "авсан" ? "Хүргэх хаяг" : "Авах хаяг"}
                action={<button type="button" onClick={() => onOpen(o.id)} className={softBtn}>Нээх</button>}
              >
                {o.status === "авсан" ? o.toDetail || o.toAddress : o.fromDetail || o.fromAddress}
              </OrderRow>
            ))}
          </OrderCard>
        </section>
      )}

      <BottomBar dark above>
        <div className="pay-bar text-white space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-baseline gap-2 text-[12px] leading-[15px] font-medium text-[var(--pay-muted)]">
              Таны орлого <span className="text-[20px] leading-[26px] tracking-[-0.02em] font-bold text-white tabular">{income.toLocaleString()} ₮</span>
            </p>
            {order.searchingSince && (
              <p className="flex items-center gap-[5px] rounded-[10px] bg-white/10 px-2.5 py-1.5 text-[13px] leading-[16px] font-semibold"><FlowIcon name="clock" /> <DeliveryTimer since={order.searchingSince} /></p>
            )}
          </div>
          {accepted ? (
            <div className="flex gap-2">
              <a href={route} target="_blank" rel="noreferrer" onClick={() => setRouted(leg)} className={`${darkBtn} shrink-0 ${routed === leg ? "" : "hv-next"}`}><Navigation className="w-[18px] h-[18px]" /> Зам заах</a>
              <button type="button" onClick={() => setAsking(true)} className={`${mainBtn} min-w-0 !px-3 ${routed === leg ? "hv-next" : ""}`}>{picked ? "Хүргэсэн" : "Ачаа авлаа"} <FlowIcon name="check" /></button>
            </div>
          ) : (
            <button type="button" onClick={onAccept} className={`${mainBtn} hv-next`}>Хүлээн авах <FlowIcon name="check" /></button>
          )}
        </div>
      </BottomBar>

      <ConfirmDialog
        open={asking}
        title={picked ? "Хүлээлгэж өгсөн үү?" : "Ачаагаа авсан уу?"}
        body={picked ? `Хүргэлт дуусаж, ${income.toLocaleString()} ₮ таны орлогод нэмэгдэнэ.` : "Захиалагч, операторт ачаа таны гарт орсныг мэдэгдэнэ."}
        confirmLabel={picked ? "Тийм, өгсөн" : "Тийм, авсан"}
        cancelLabel="Үгүй"
        destructive={false}
        onConfirm={picked ? onDeliver : onPickup}
        onClose={() => setAsking(false)}
      />
    </>
  );
}
