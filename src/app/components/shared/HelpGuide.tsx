import { useState, useEffect, type ReactNode } from "react";
import { CircleHelp } from "lucide-react";
import { OrderCard, RowNumber, mainBtn } from "./OrderCard";
import { Sheet, roundBtn } from "./Sheet";

const SEEN_KEY_PREFIX = "hvrgelt_help_seen_";

// Тухайн үүргийн апп-д анх удаа орж ирэхэд зааврыг автоматаар нээнэ,
// дараа нь зөвхөн "Заавар" дарж дахин үзнэ.
export function useFirstVisitHelp(role: string, enabled = true) {
  const key = SEEN_KEY_PREFIX + role;
  const [open, setOpen] = useState(false);

  // enabled болмогц (жишээ нь хүргэгч баталгаажмагц) анх удаа нээнэ
  useEffect(() => {
    if (!enabled) return;
    try { if (!localStorage.getItem(key)) setOpen(true); } catch { /* noop */ }
  }, [enabled, key]);

  useEffect(() => {
    if (open) {
      try { localStorage.setItem(key, "1"); } catch { /* noop */ }
    }
  }, [open, key]);

  return [open, setOpen] as const;
}

export function HelpButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={roundBtn} aria-label="Заавар">
      <CircleHelp className="w-5 h-5" />
    </button>
  );
}

interface HelpModalProps {
  open: boolean;
  title: string;
  steps: string[];
  onClose: () => void;
  /** Алхмуудын доор (утасны дугаар гэх мэт) */
  children?: ReactNode;
}

export function HelpModal({ open, title, steps, onClose, children }: HelpModalProps) {
  return (
    <Sheet open={open} onClose={onClose} z={100} title={title} footer={<button type="button" onClick={onClose} className={mainBtn}>Ойлголоо</button>}>
      <p className="flex items-center gap-3 rounded-[14px] bg-secondary text-primary px-3 py-2.5 text-[13px] leading-[18px] font-semibold">
        <span aria-hidden className="hv-next shrink-0 w-7 h-7 rounded-[9px] bg-primary" />
        Дараа нь юу дарахыг ингэж лугшиж заана.
      </p>
      <OrderCard>
        {steps.map((step, i) => (
          <div key={step} className="flex items-start gap-2.5 px-3 py-3">
            <RowNumber n={i + 1} />
            <p className="flex-1 pt-1 text-[14px] leading-[20px]">{step}</p>
          </div>
        ))}
      </OrderCard>
      {children}
    </Sheet>
  );
}
