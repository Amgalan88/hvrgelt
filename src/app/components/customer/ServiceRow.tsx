import { CheckCircle, ChevronRight } from "lucide-react";
import { ServiceThumb } from "./ServiceThumb";
import type { Service } from "./services";
import { startingPrice, type Tariff } from "../../lib/pricing";

/**
 * Үйлчилгээний нэг мөр — нүүр хуудас, захиалгын 1-р алхам хоёулаа ашиглана.
 * Хайрцаггүй: мөрүүдийг эцэг нь нимгэн зураасаар тусгаарлана.
 * Зөвхөн бодит үнэ брэнд өнгөтэй, "Үнэ тохиролцоно" саарал.
 */
export function ServiceRow({
  sv, tariff, active = false, onClick,
}: {
  sv: Service;
  tariff?: Tariff | null;
  active?: boolean;
  onClick: () => void;
}) {
  const from = startingPrice(tariff, sv.id);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active || undefined}
      className="group w-full h-full flex items-center gap-3.5 py-3 text-left"
    >
      <span
        className={`w-14 h-14 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 transition-colors ${
          active ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary group-hover:bg-primary/20"
        }`}
      >
        <ServiceThumb id={sv.id} iconClassName="w-6 h-6" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-base font-semibold leading-snug group-hover:text-primary transition-colors">{sv.label}</span>
        <span className="block text-sm font-normal text-muted-foreground leading-snug mt-0.5">{sv.desc}</span>
        {from != null
          ? <span className="block text-sm font-bold text-primary mt-0.5">₮{from.toLocaleString()}-аас</span>
          : <span className="block text-sm font-normal text-muted-foreground mt-0.5">Үнэ тохиролцоно</span>}
      </span>
      {active
        ? <CheckCircle className="w-5 h-5 text-primary shrink-0" aria-label="Сонгосон" />
        : <ChevronRight className="w-5 h-5 text-muted-foreground/60 shrink-0 group-hover:text-primary transition-colors" aria-hidden />}
    </button>
  );
}
