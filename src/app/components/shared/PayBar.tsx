import { useEffect, useState, type ReactNode } from "react";
import { FlowIcon } from "./FlowIcon";

/** Секундийг мм:сс, нэг цагаас хэтэрвэл ц:мм:сс */
export function formatElapsed(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * Хүргэлтийн цаг. Төлбөр баталгаажсан мөчийг сервер тэмдэглэдэг (orders.searching_since)
 * тул хуудас дахин ачаалсан ч, өөр утаснаас харсан ч ижил тоолно.
 */
export function DeliveryTimer({ since }: { since?: string }) {
  const start = since ? Date.parse(since) : NaN;
  const running = Number.isFinite(start);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running, start]);
  return (
    <span className="tabular" role="timer" aria-label="Хүргэлтийн цаг">
      {running ? formatElapsed((now - start) / 1000) : "—"}
    </span>
  );
}

/**
 * Бараан төлбөрийн хэсэг: зүүн талд дүн, баруун талд хүргэлтийн цаг, доор нь үндсэн товч.
 * flush: дэлгэцийн доод ирмэгт наалдсан хувилбар (хүрээг эцэг элемент нь өгнө).
 */
export function PayBar({
  label = "Нийт төлбөр", amount, fallback = "Оператор тогтооно", aside, flush = false, children,
}: {
  label?: string;
  amount?: number | null;
  /** Үнэ хараахан гараагүй үед */
  fallback?: string;
  /** icon өгөөгүй бол цаг */
  aside?: { label: string; value: ReactNode; icon?: ReactNode };
  flush?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={`pay-bar text-white space-y-2.5 ${flush ? "" : "rounded-[18px] bg-[var(--pay)] px-4 pt-3.5 pb-4"}`}>
      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0 space-y-0.5">
          <p className="text-[12px] leading-[15px] font-medium text-[var(--pay-muted)]">{label}</p>
          {amount
            ? <p className="text-[28px] leading-[36px] tracking-[-0.03em] font-bold tabular">{amount.toLocaleString()} ₮</p>
            : <p className="text-[18px] leading-[36px] font-bold">{fallback}</p>}
        </div>
        {aside && (
          <div className="shrink-0 flex flex-col items-end gap-1">
            <p className="text-[11px] leading-[14px] font-medium text-[var(--pay-muted)]">{aside.label}</p>
            <p className="flex items-center gap-[5px] rounded-[12px] bg-white/10 px-2.5 py-2 text-[14px] leading-[17px] font-semibold tabular">
              {aside.icon ?? <FlowIcon name="clock" />}
              <span className={aside.icon ? "" : "min-w-16 text-center"}>{aside.value}</span>
            </p>
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
