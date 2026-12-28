import { useState } from "react";
import { MessageSquare, Phone } from "lucide-react";
import { NotifyCard } from "../shared/NotifyCard";
import { SectionTitle } from "../shared/Menu";
import { OrderCard, quietBtn, softBtn, titleCls } from "../shared/OrderCard";
import { RowAction } from "../shared/OrderListRow";
import { OrderScene } from "../shared/OrderScene";
import type { CourierAccount } from "../shared/store";
import { useUndo } from "../shared/Undo";
import { dayLabel } from "../../lib/days";
import { PersonRow, courierMark, isPending } from "./AdminPeople";

export interface FeedbackItem {
  id: string;
  orderId?: string;
  phone: string;
  message: string;
  createdAt: string;
  handled: boolean;
}

interface AdminHomeProps {
  couriers: CourierAccount[];
  feedback: FeedbackItem[];
  ordersOpen: boolean;
  onOpenCourier: (c: CourierAccount) => void;
  onOpenOrders: () => void;
  onHandleFeedback: (id: string, handled: boolean) => void | Promise<void>;
}

/** Шийдвэр хүлээж буй бүх зүйл нэг дор: хаалттай захиалга, шалгах хүргэгч, санал */
export function AdminHome({ couriers, feedback, ordersOpen, onOpenCourier, onOpenOrders, onHandleFeedback }: AdminHomeProps) {
  const [showHandled, setShowHandled] = useState(false);
  const { offerUndo } = useUndo();
  const pending = couriers.filter(isPending);
  const fresh = feedback.filter((f) => !f.handled);
  const handled = feedback.filter((f) => f.handled);
  const count = pending.length + fresh.length + (ordersOpen ? 0 : 1);
  const next = !ordersOpen ? "orders" : pending[0]?.id ?? fresh[0]?.id;

  const [error, setError] = useState("");
  async function setHandled(f: FeedbackItem, value: boolean) {
    setError("");
    try {
      await onHandleFeedback(f.id, value);
      if (value) offerUndo("Санал шийдвэрлэгдлээ", () => void setHandled(f, false));
    } catch {
      setError("Хадгалж чадсангүй. Дахин оролдоно уу.");
    }
  }

  return (
    <>
      {count === 0 && <OrderScene kind="price" className="max-w-[440px]" />}
      <h1 className={`${titleCls} pb-0.5`} aria-live="polite">{count ? `Танд ${count} ажил байна` : "Одоо хийх ажил алга"}</h1>
      {count === 0 && <p className="text-[14px] leading-[20px] text-muted-foreground">Та хүлээхэд болно. Шинэ хүргэгч баримтаа оруулах, санал ирэхэд энд гарч ирнэ.</p>}

      {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}
      {!ordersOpen && (
        <OrderCard>
          <div className="px-3 py-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[14px] leading-[18px] font-semibold">Захиалга хаалттай байна</p>
              <p className="mt-0.5 text-[12px] leading-[16px] text-muted-foreground">Захиалагч одоо захиалга өгч чадахгүй.</p>
            </div>
            <RowAction next={next === "orders"} onClick={onOpenOrders}>Нээх</RowAction>
          </div>
        </OrderCard>
      )}

      {pending.length > 0 && (
        <>
          <SectionTitle>Шалгах хүргэгч</SectionTitle>
          <OrderCard>
            {pending.map((c) => (
              <PersonRow
                key={c.id}
                mark={courierMark(c)}
                name={c.name}
                sub="Баримтаа бүрэн оруулсан"
                onOpen={() => onOpenCourier(c)}
                action={<RowAction next={next === c.id} onClick={() => onOpenCourier(c)}>Шалгах</RowAction>}
              />
            ))}
          </OrderCard>
        </>
      )}

      {fresh.length > 0 && (
        <>
          <SectionTitle>Санал, гомдол</SectionTitle>
          {fresh.map((f) => (
            <OrderCard key={f.id}>
              <FeedbackBody item={f} />
              <div className="p-3 flex gap-2">
                <a href={`tel:${f.phone}`} className={`${softBtn} flex-1 ${next === f.id ? "hv-next" : ""}`}><Phone className="w-4 h-4" /> Залгах</a>
                <button type="button" onClick={() => void setHandled(f, true)} className={`${softBtn} flex-1`}>Шийдвэрлэсэн</button>
              </div>
            </OrderCard>
          ))}
        </>
      )}

      <NotifyCard role="superadmin" userId="superadmin" hint={count === 0} />

      {handled.length > 0 && (
        showHandled ? (
          <>
            <SectionTitle>Шийдвэрлэсэн санал</SectionTitle>
            <OrderCard>
              {handled.map((f) => (
                <div key={f.id} className="pb-2">
                  <FeedbackBody item={f} />
                  <button type="button" onClick={() => void setHandled(f, false)} className={`${softBtn} mx-3`}>Дахин нээх</button>
                </div>
              ))}
            </OrderCard>
          </>
        ) : <button type="button" onClick={() => setShowHandled(true)} className={quietBtn}><MessageSquare className="w-4 h-4" /> Шийдвэрлэсэн санал ({handled.length})</button>
      )}
    </>
  );
}

function FeedbackBody({ item }: { item: FeedbackItem }) {
  return (
    <div className="px-3 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] leading-[17px] font-bold tabular">{item.phone}</p>
        <p className="shrink-0 text-[12px] leading-[16px] text-muted-foreground">{dayLabel(item.createdAt)}</p>
      </div>
      <p className="mt-1 text-[14px] leading-5 whitespace-pre-line break-words">{item.message}</p>
      {item.orderId && <p className="mt-1 text-[12px] leading-[16px] text-muted-foreground tabular">Захиалга {item.orderId}</p>}
    </div>
  );
}
