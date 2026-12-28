import { FlowIcon } from "../shared/FlowIcon";
import { fieldCls, Field } from "../shared/Field";
import { mainBtn } from "../shared/OrderCard";
import { Sheet } from "../shared/Sheet";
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
  const pickCls = (on: boolean) => `rounded-[12px] font-bold transition-colors ${on ? "bg-primary text-primary-foreground" : "bg-card border border-border hover:border-primary/40"}`;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Юу хүргүүлэх вэ?"
      footer={
        <button type="button" onClick={onClose} disabled={missing} className={`${mainBtn} ${missing ? "" : "hv-next"}`}>
          {missing ? "Ачааны жингээ сонгоно уу" : <>Болсон <FlowIcon name="check" /></>}
        </button>
      }
    >
      <ServicePick value={service.id} tariff={tariff} onPick={onService} />

      {needsWeight && (
        <div className="space-y-1.5">
          <p className="text-[13px] leading-[17px] font-bold">Ачааны жин</p>
          <div className={`grid grid-cols-4 gap-1.5 rounded-[12px] ${missing ? "hv-next" : ""}`} role="radiogroup" aria-label="Ачааны жин">
            {WEIGHT_STEPS.map((w) => (
              <button key={w} type="button" role="radio" aria-checked={cargo.weightKg === w} aria-label={`${w} кг хүртэл`} onClick={() => onCargo({ ...cargo, weightKg: w })} className={`min-h-12 text-[15px] leading-[19px] ${pickCls(cargo.weightKg === w)}`}>
                {w} кг
              </button>
            ))}
          </div>
        </div>
      )}

      {subs.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {subs.map((sub) => (
            <button key={sub.id} type="button" aria-pressed={sub.id === subId} onClick={() => onSub(sub.id === subId ? null : sub.id)} className={`min-h-11 px-3.5 text-[13px] leading-[17px] ${pickCls(sub.id === subId)}`}>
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

      <Field label="Хүргэгчид хэлэх зүйл" optional>
        {(id) => <textarea id={id} value={note} onChange={(e) => onNote(e.target.value)} rows={2} placeholder={service.notePlaceholder} className={`${fieldCls} resize-none`} />}
      </Field>

      {quote && (
        <dl className="rounded-[14px] bg-secondary px-3 py-2.5 space-y-1 text-[13px] leading-[18px]">
          <div className="flex justify-between gap-3 font-bold"><dt>Үнэ · {quote.km.toFixed(1)} км</dt><dd className="tabular">{quote.price.toLocaleString()} ₮</dd></div>
          {quote.lines.length > 1 && quote.lines.map((l) => (
            <div key={l.label} className="flex justify-between gap-3 text-muted-foreground"><dt>{l.label}</dt><dd className="tabular">{l.amount.toLocaleString()} ₮</dd></div>
          ))}
        </dl>
      )}
    </Sheet>
  );
}
