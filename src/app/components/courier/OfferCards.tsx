import { useState } from "react";
import { Loader2, Navigation } from "lucide-react";
import type { Order } from "../shared/types";
import { OrderCard, OrderNotice, mainBtn, titleCls } from "../shared/OrderCard";
import { AddressRows, OrderFacts } from "../shared/OrderFacts";
import { PayBar } from "../shared/PayBar";
import { courierIncome } from "./income";

export interface Offer {
  order: Order;
  /** Хүргэгчээс авах цэг хүртэл (км) */
  kmToPickup: number | null;
}

interface OfferCardsProps {
  offers: Offer[];
  onClaim: (orderId: string) => Promise<boolean>;
}

/** Ойр байгаа хүргэгчид ирсэн санал. Эхэлж "Авах" дарсан нь авна */
export function OfferCards({ offers, onClaim }: OfferCardsProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [lost, setLost] = useState(false);

  async function claim(id: string) {
    setBusy(id);
    setLost(false);
    try {
      setLost(!(await onClaim(id)));
    } catch {
      setLost(true);
    } finally {
      setBusy(null);
    }
  }

  const lostNote = lost && (
    <OrderCard><OrderNotice title="Амжсангүй">Энэ захиалгыг өөр хүргэгч түрүүлж авлаа. Дараагийн санал удахгүй ирнэ.</OrderNotice></OrderCard>
  );
  if (offers.length === 0) return lostNote || null;

  return (
    <section className="space-y-[9px]" aria-label="Шинэ санал">
      <div className="pb-0.5">
        <h1 className={titleCls} aria-live="polite">{offers.length > 1 ? `${offers.length} шинэ санал` : "Шинэ санал ирлээ"}</h1>
        <p className="mt-0.5 text-[14px] leading-[18px] text-muted-foreground">Эхэлж «Авах» дарсан хүргэгч авна.</p>
      </div>
      {lostNote}
      {offers.map(({ order: o, kmToPickup }, i) => (
        <article key={o.id} className="rounded-[18px] border border-border bg-card overflow-hidden">
          <div className="divide-y divide-border">
            <AddressRows order={o} />
            <OrderFacts order={o} />
          </div>
          <div className="px-4 pt-3 pb-4 bg-[var(--pay)]">
            <PayBar
              flush
              label={o.distance > 0 ? `Таны орлого · ${o.distance.toFixed(1)} км зам` : "Таны орлого"}
              amount={courierIncome(o.price)}
              aside={kmToPickup != null ? {
                label: "Авах цэг хүртэл",
                icon: <Navigation className="w-3.5 h-3.5" />,
                value: kmToPickup < 1 ? `${Math.max(10, Math.round(kmToPickup * 100) * 10)} м` : `${kmToPickup.toFixed(1)} км`,
              } : undefined}
            >
              <button type="button" onClick={() => void claim(o.id)} disabled={busy !== null} className={`${mainBtn} ${i === 0 ? "hv-next" : ""}`}>
                {busy === o.id ? <Loader2 className="w-5 h-5 animate-spin" /> : "Авах"}
              </button>
            </PayBar>
          </div>
        </article>
      ))}
    </section>
  );
}
