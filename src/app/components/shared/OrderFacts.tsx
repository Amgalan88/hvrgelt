import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Package, X } from "lucide-react";
import type { Order } from "./types";
import { OrderRow, RowNumber } from "./OrderCard";
import { useDialog } from "./Sheet";
import { VoicePlayer } from "./VoiceNote";
import { SERVICE_SHORT, serviceById, subServiceById } from "../customer/services";

/** Жижиг зураг. Дарахад бүтэн дэлгэцээр томорно */
export function PhotoZoom({ src, alt, className = "w-14 h-14 rounded-[12px]" }: { src: string; alt: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useDialog(open, () => setOpen(false));
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`${alt}: томруулах`} className={`shrink-0 overflow-hidden border border-border ${className}`}>
        <img src={src} alt={alt} className="w-full h-full object-cover" loading="lazy" />
      </button>
      {createPortal(<AnimatePresence>
        {open && (
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            className="fixed inset-0 z-[125] bg-black/85 flex items-center justify-center p-4 focus:outline-none"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={(e) => { e.stopPropagation(); setOpen(false); }}
          >
            <img src={src} alt={alt} className="max-w-full max-h-full rounded-[14px] object-contain" />
            <button type="button" aria-label="Хаах" className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] w-11 h-11 rounded-full bg-white text-black flex items-center justify-center"><X className="w-5 h-5" /></button>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </>
  );
}

/** Авах, хүргэх хоёр хаяг, дуут тайлбартайгаа. at: одоо аль цэг рүү явж байгаа */
export function AddressRows({ order, at }: { order: Order; at?: "from" | "to" }) {
  return (
    <>
      <OrderRow n={1} label={at === "to" ? "Авсан хаяг" : "Авах хаяг"} state={at === "from" ? "next" : at === "to" ? "done" : undefined} below={<VoicePlayer url={order.fromVoiceUrl} label="Авах хаягийн дуут мессеж" />}>
        {order.fromDetail || order.fromAddress}
      </OrderRow>
      <OrderRow n={2} label="Хүргэх хаяг" state={at === "to" ? "next" : undefined} below={<VoicePlayer url={order.toVoiceUrl} label="Хүргэх хаягийн дуут мессеж" />}>
        {order.toDetail || order.toAddress}
      </OrderRow>
    </>
  );
}

/** Анхаарах зүйлс. Яаралтай нь хамгийн тод */
export function OrderFlags({ order }: { order: Order }) {
  const flags = [order.urgent && "Яаралтай", order.fragile && "Хэврэг", order.handToHand && "Гараас гарт"].filter(Boolean) as string[];
  if (!flags.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {flags.map((f) => (
        <span key={f} className={`px-2 py-1 rounded-[9px] text-[11px] leading-[14px] font-bold ${f === "Яаралтай" ? "bg-lime text-lime-foreground" : "bg-secondary text-primary"}`}>{f}</span>
      ))}
    </div>
  );
}

export function cargoLine(order: Order): string {
  const id = order.serviceId ?? "";
  return [
    SERVICE_SHORT[id] ?? serviceById(id)?.label ?? "Хүргэлт",
    subServiceById(id, order.subServiceId)?.label,
    order.weightKg ? `${order.weightKg} кг` : null,
  ].filter(Boolean).join(", ");
}

/** Юу хүргэх вэ: ачаа, анхаарах зүйл, тэмдэглэл, зураг. Захиалагч, хүргэгч, оператор ижил харна */
export function OrderFacts({ order }: { order: Order }) {
  const note = order.packageNote && order.packageNote !== "Тэмдэглэлгүй" ? order.packageNote : "";
  const flagged = order.urgent || order.fragile || order.handToHand;
  return (
    <div className="px-3 py-[11px] space-y-2">
      <div className="flex items-center gap-2">
        <RowNumber n={<Package className="w-3.5 h-3.5" strokeWidth={2.2} />} small />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[12px] leading-[15px] font-semibold text-muted-foreground">Юу хүргэх вэ?</p>
          <p className="text-[14px] leading-[18px] font-semibold">{cargoLine(order)}</p>
        </div>
        {order.cargoPhotoUrl && <PhotoZoom src={order.cargoPhotoUrl} alt="Ачааны зураг" />}
      </div>
      {flagged && <OrderFlags order={order} />}
      {note && <p className="rounded-[12px] bg-secondary px-3 py-2 text-[13px] leading-[18px] whitespace-pre-line break-words">{note}</p>}
      {(order.basket?.length ?? 0) > 0 && (
        <p className="text-[12px] leading-[16px] text-muted-foreground">
          Сагс: <span className="font-semibold text-foreground">{order.basket!.map((b) => `${b.name} × ${b.qty}`).join(", ")}</span> · {(order.basketTotal ?? 0).toLocaleString()} ₮
        </p>
      )}
    </div>
  );
}
