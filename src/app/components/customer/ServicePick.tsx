import { ServiceThumb } from "./ServiceThumb";
import { ACTIVE_SERVICES } from "./services";
import { startingPrice, type Tariff } from "../../lib/pricing";

/** Нэг мөрт багтах богино нэр (бүтэн нэр нь дэлгэц уншигчид) */
export const SERVICE_SHORT: Record<string, string> = {
  goods: "20 кг хүртэл ачаа",
  "goods-heavy": "20 кг-аас дээш ачаа",
  kids: "Хүүхэд хүргэлт",
};

/** Юу хүргүүлэх вэ: зэрэгцсэн картуудаас нэгийг сонгоно */
export function ServicePick({ value, tariff, onPick }: { value: string; tariff: Tariff; onPick: (id: string) => void }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(3, ACTIVE_SERVICES.length)}, minmax(0, 1fr))` }} role="radiogroup" aria-label="Юу хүргүүлэх вэ?">
      {ACTIVE_SERVICES.map((sv) => {
        const on = sv.id === value;
        const from = startingPrice(tariff, sv.id);
        return (
          <button
            key={sv.id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={sv.label}
            onClick={() => onPick(sv.id)}
            className={`rounded-[14px] border-2 px-1.5 py-2.5 flex flex-col items-center text-center gap-1.5 transition-colors ${on ? "border-primary bg-secondary" : "border-transparent bg-card hover:border-primary/30"}`}
          >
            <span className={`w-9 h-9 rounded-[11px] overflow-hidden flex items-center justify-center ${on ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"}`}>
              <ServiceThumb id={sv.id} iconClassName="w-5 h-5" />
            </span>
            <span className="text-[13px] leading-[16px] font-semibold">{SERVICE_SHORT[sv.id] ?? sv.label}</span>
            <span className={`text-[11px] leading-[14px] ${from != null ? "font-bold text-primary" : "font-medium text-muted-foreground"}`}>
              {from != null ? `${from.toLocaleString()} ₮-өөс` : "Үнэ тохирно"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
