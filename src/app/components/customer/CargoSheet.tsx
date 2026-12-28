import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { mainBtn } from "../shared/OrderCard";
import type { Quote, Tariff } from "../../lib/pricing";
import { CargoDetails, type CargoInfo } from "./CargoDetails";
import { ServicePick } from "./ServicePick";
import { visibleSubs, type Service } from "./services";

const WEIGHT_STEPS = [5, 10, 15, 20] as const;

/** Ачааны бүх сонголт нэг цонхонд: үйлчилгээ, жин, нэмэлт, тэмдэглэл */
export function CargoSheet({
  open, onClose, service, onService, subId, onSub, cargo, onCargo, note, onNote, needsWeight, tariff, autoPrice, quote,
}: {
  open: boolean;
  onClose: () => void;
  service: Service;
  onService: (id: string) => void;
  subId: string | null;
  onSub: (id: string | null) => void;
  cargo: CargoInfo;
  onCargo: (c: CargoInfo) => void;
  note: string;
  onNote: (v: string) => void;
  needsWeight: boolean;
  tariff: Tariff;
  autoPrice: boolean;
  /** Үнийн задаргаа харуулахад */
  quote?: Quote | null;
}) {
  const subs = visibleSubs(service);
  const missing = needsWeight && !cargo.weightKg;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Юу хүргүүлэх вэ?"
            className="bg-background w-full max-w-[440px] rounded-t-[14px] sm:rounded-[14px] max-h-[90dvh] flex flex-col"
            initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }}
            transition={{ type: "spring", damping: 28, stiffness: 340 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pl-5 pr-2 pt-3">
              <h2 className="text-xl font-bold">Юу хүргүүлэх вэ?</h2>
              <button type="button" onClick={onClose} aria-label="Хаах" className="w-11 h-11 flex items-center justify-center text-muted-foreground"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-5 py-3 space-y-4 overflow-y-auto">
              <ServicePick value={service.id} tariff={tariff} onPick={onService} />

              {needsWeight && (
                <div>
                  <p className="text-base font-bold">Ачааны жин</p>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Ачааны жин">
                    {WEIGHT_STEPS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        role="radio"
                        aria-checked={cargo.weightKg === w}
                        aria-label={`${w} кг хүртэл`}
                        onClick={() => onCargo({ ...cargo, weightKg: w })}
                        className={`min-h-12 rounded-[10px] text-base font-bold transition-colors ${cargo.weightKg === w ? "bg-primary text-primary-foreground" : "bg-card border border-border"}`}
                      >
                        {w} кг
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {subs.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {subs.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      aria-pressed={sub.id === subId}
                      onClick={() => onSub(sub.id === subId ? null : sub.id)}
                      className={`min-h-11 px-3.5 rounded-[10px] text-sm font-semibold transition-colors ${sub.id === subId ? "bg-primary text-primary-foreground" : "bg-card border border-border"}`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}

              {service.needsCargo && (
                <CargoDetails
                  value={cargo}
                  onChange={onCargo}
                  prices={autoPrice ? { handToHand: tariff.handToHand, urgent: tariff.urgentExtra, fragile: tariff.fragileExtra } : undefined}
                />
              )}

              <div>
                <label htmlFor="order-note" className="block text-base font-bold">Хүргэгчид хэлэх зүйл <span className="text-[13px] font-normal text-muted-foreground">· Заавал биш</span></label>
                <textarea
                  id="order-note"
                  value={note}
                  onChange={(e) => onNote(e.target.value)}
                  rows={2}
                  placeholder={service.notePlaceholder}
                  className="mt-1.5 block w-full min-h-[74px] rounded-[9px] border border-border bg-card p-[9px] text-base placeholder:text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              {quote && (
                <dl className="rounded-[14px] bg-secondary px-3 py-2.5 space-y-1 text-[13px]">
                  <div className="flex justify-between gap-3 font-bold"><dt>Үнэ · {quote.km.toFixed(1)} км</dt><dd className="tabular">{quote.price.toLocaleString()} ₮</dd></div>
                  {quote.lines.length > 1 && quote.lines.map((l) => (
                    <div key={l.label} className="flex justify-between gap-3 text-muted-foreground"><dt>{l.label}</dt><dd className="tabular">{l.amount.toLocaleString()} ₮</dd></div>
                  ))}
                </dl>
              )}
            </div>
            <div className="px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={onClose} disabled={missing} className={mainBtn}>{missing ? "Ачааны жингээ сонгоно уу" : "Болсон"}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
