import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import type { Order } from "./types";
import { RowNumber } from "./OrderCard";
import { serviceIcon } from "../customer/serviceIcons";

/** Жагсаалт доторх захиалга: хаяг, үнэ дээр нь, төлөв ба нэг үйлдэл доор нь. Дарахад нээгдэнэ */
export function OrderListRow({ order: o, onOpen, chip, action }: { order: Order; onOpen: () => void; chip: ReactNode; action?: ReactNode }) {
  const Icon = serviceIcon(o.serviceId);
  return (
    <div className="px-3 py-[11px] space-y-2.5 hover:bg-secondary/40 transition-colors">
      <button type="button" onClick={onOpen} className="w-full flex items-center gap-2.5 text-left">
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
        <div className="min-w-0 flex flex-wrap items-center gap-1.5">{chip}</div>
        {action}
      </div>
    </div>
  );
}

/** Мөрийн үндсэн үйлдэл. next: хамгийн түрүүнд дарах нь */
export function RowAction({ onClick, next = false, children }: { onClick: () => void; next?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`shrink-0 min-h-11 px-3.5 rounded-[12px] bg-primary text-primary-foreground text-[13px] leading-[17px] font-bold hover:bg-primary/90 transition-colors ${next ? "hv-next" : ""}`}>{children}</button>
  );
}
