import { useEffect, useState, type ReactNode } from "react";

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
      {running ? formatElapsed((now - start) / 1000) : "00:00"}
    </span>
  );
}

/**
 * Бараан төлбөрийн хэсэг: зүүн талд дүн, баруун талд хүргэлтийн цаг эсвэл зай, доор нь үндсэн товч.
 */
export function PayBar({
  label = "Нийт төлбөр", amount, fallback = "Оператор тогтооно", aside, children,
}: {
  label?: string;
  amount?: number | null;
  /** Үнэ хараахан гараагүй үед */
  fallback?: string;
  aside?: { label: string; value: ReactNode };
  children?: ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-[#16181d] text-white p-4 ring-1 ring-white/10">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-white/70">{label}</p>
          {amount
            ? <p className="text-[1.75rem] leading-tight font-extrabold tabular">₮{amount.toLocaleString()}</p>
            : <p className="text-lg leading-snug font-bold">{fallback}</p>}
        </div>
        {aside && (
          <div className="text-right shrink-0">
            <p className="text-xs text-white/70">{aside.label}</p>
            <p className="text-xl leading-tight font-bold tabular">{aside.value}</p>
          </div>
        )}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
