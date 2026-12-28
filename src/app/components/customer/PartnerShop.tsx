import { useEffect, useMemo, useState } from "react";
import { Minus, Package, Plus } from "lucide-react";
import type { BasketItem, PartnerProduct } from "../shared/types";
import { FlowIcon } from "../shared/FlowIcon";
import { OrderCard, OrderNotice, mainBtn } from "../shared/OrderCard";
import { Sheet } from "../shared/Sheet";
import type { Partner } from "./partners";

interface PartnerShopProps {
  partner: Partner | null;
  products: PartnerProduct[];
  initial: BasketItem[];
  onClose: () => void;
  onConfirm: (items: BasketItem[]) => void;
}

const stepBtn = "relative after:absolute after:-inset-1 w-9 h-9 rounded-[11px] flex items-center justify-center transition-colors disabled:opacity-35";

/**
 * Газрын бараанаас сагслах цонх. Барааны төлбөрийг захиалагч тухайн газарт
 * өөрөө төлнө, хүргэлтийн төлбөр тусдаа.
 */
export function PartnerShop({ partner, products, initial, onClose, onConfirm }: PartnerShopProps) {
  const [qty, setQty] = useState<Record<string, number>>({});
  useEffect(() => {
    if (partner) setQty(Object.fromEntries(initial.map((i) => [i.productId, i.qty])));
    // Цонх нээгдэх бүрт өмнөх сагсаар эхэлнэ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partner?.id]);

  const inStock = products.filter((p) => p.inStock);
  const items: BasketItem[] = useMemo(
    () => inStock.filter((p) => (qty[p.id] ?? 0) > 0).map((p) => ({ productId: p.id, name: p.name, price: p.price, qty: qty[p.id] })),
    [inStock, qty],
  );
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const bump = (id: string, d: number) => setQty((q) => ({ ...q, [id]: Math.max(0, (q[id] ?? 0) + d) }));

  return (
    <Sheet
      open={!!partner}
      onClose={onClose}
      z={60}
      title={partner?.name}
      subtitle="Авах бараагаа + дарж нэмнэ үү"
      footer={
        <div className="space-y-2.5">
          <p className="flex items-baseline justify-between text-[13px] leading-[17px] text-muted-foreground">Барааны дүн <b className="text-[17px] leading-[22px] text-foreground tabular">{total.toLocaleString()} ₮</b></p>
          <button type="button" onClick={() => onConfirm(items)} disabled={!items.length} className={`${mainBtn} ${items.length ? "hv-next" : ""}`}>
            {items.length ? <>{items.length} бараа, үргэлжлүүлэх <FlowIcon name="arrow" /></> : "Бараагаа сонгоно уу"}
          </button>
        </div>
      }
    >
      <OrderCard>
        {inStock.map((p, i) => {
          const n = qty[p.id] ?? 0;
          return (
            <div key={p.id} className="flex items-center gap-2.5 px-3 py-2.5">
              {p.imageUrl
                ? <img src={p.imageUrl} alt="" className="shrink-0 w-12 h-12 rounded-[12px] object-cover" loading="lazy" />
                : <span className="shrink-0 w-12 h-12 rounded-[12px] bg-secondary text-primary flex items-center justify-center"><Package className="w-5 h-5" aria-hidden /></span>}
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[14px] leading-[18px] font-semibold">{p.name}</p>
                <p className="text-[12px] leading-[16px] text-muted-foreground tabular">{p.price.toLocaleString()} ₮ / {p.unit}</p>
              </div>
              {n > 0 && (
                <>
                  <button type="button" onClick={() => bump(p.id, -1)} aria-label={`${p.name} хасах`} className={`${stepBtn} bg-secondary text-primary`}><Minus className="w-4 h-4" /></button>
                  <span className="w-5 text-center text-[15px] font-bold tabular" aria-live="polite">{n}</span>
                </>
              )}
              <button type="button" onClick={() => bump(p.id, 1)} aria-label={`${p.name} нэмэх`} className={`${stepBtn} bg-primary text-primary-foreground ${!items.length && i === 0 ? "hv-next" : ""}`}><Plus className="w-4 h-4" /></button>
            </div>
          );
        })}
        <OrderNotice>{partner?.paymentQrUrl ? "Барааны төлбөрийг тухайн газарт QR-аар төлнө. Хүргэлтийн төлбөр тусдаа." : "Барааны төлбөрийг тухайн газарт төлнө. Хүргэлтийн төлбөр тусдаа."}</OrderNotice>
      </OrderCard>
    </Sheet>
  );
}
