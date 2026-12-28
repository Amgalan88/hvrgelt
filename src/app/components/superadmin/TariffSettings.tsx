import { useState, type ReactNode } from "react";
import { fieldCls, Switch } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { MenuRow, SectionTitle } from "../shared/Menu";
import { OrderCard, OrderNotice, mainBtn } from "../shared/OrderCard";
import { Sheet, useLast } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import { Calculator } from "lucide-react";
import { priceForKm, ROAD_FACTOR, ROUND_TO, URGENT_MINUTES, type Tariff } from "../../lib/pricing";

interface TariffSettingsProps {
  open: boolean;
  tariff: Tariff;
  onSave: (t: Tariff) => Promise<void>;
  onClose: () => void;
}

type FieldKey = Exclude<keyof Tariff, "enabled">;
interface TariffField { key: FieldKey; label: string; unit: "₮" | "км"; hint?: string }

const GROUPS: { title: string; fields: TariffField[] }[] = [
  {
    title: "Суурь төлбөр",
    fields: [
      { key: "base", label: "Захиалга бүрд", unit: "₮" },
      { key: "includedKm", label: "Суурьт багтах зай", unit: "км", hint: "0 бол эхний км-ээс тооцно" },
    ],
  },
  {
    title: "Км тутмын үнэ",
    fields: [
      { key: "perKm", label: "Ойр зай", unit: "₮" },
      { key: "tier1Km", label: "Ойр зайн дээд хил", unit: "км" },
      { key: "perKm2", label: "Дунд зай", unit: "₮" },
      { key: "tier2Km", label: "Хол зай эхлэх", unit: "км" },
      { key: "perKm3", label: "Хол зай", unit: "₮", hint: "Нийт зай аль хэсэгт орохоор бүх км-ийг тэр үнээр бодно" },
    ],
  },
  {
    title: "Нэмэлт төлбөр",
    fields: [
      { key: "handToHand", label: "Гараас гарт", unit: "₮", hint: "Орж авах, оруулж өгөх" },
      { key: "urgentExtra", label: "Яаралтай", unit: "₮", hint: `${URGENT_MINUTES} минутын дотор` },
      { key: "fragileExtra", label: "Хэврэг ачаа", unit: "₮" },
    ],
  },
];

/** Тоон үзүүлэлтээр урьдчилан харах зай */
const PREVIEW_KM = [3, 5, 9, 12];

/** Байршлаар шууд үнэ бодох тариф: 20 кг хүртэлх ачаа */
export function TariffSettings({ open, ...props }: TariffSettingsProps) {
  const [last, key] = useLast(open ? props.tariff : null);
  if (!last) return null;
  return <Panel key={key} {...props} open={open} />;
}

function Panel({ open, tariff, onSave, onClose }: TariffSettingsProps) {
  const [draft, setDraft] = useState<Tariff>(tariff);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dirty = JSON.stringify(draft) !== JSON.stringify(tariff);

  async function save() {
    if (saving || !dirty) return;
    setSaving(true);
    setError("");
    try {
      await onSave(draft);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Хадгалж чадсангүй.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Шууд үнэ"
      subtitle="20 кг хүртэлх ачаа. Хоёр цэгээ заасан захиалгад үнэ шууд гарна."
      footer={
        <>
          {error && <p role="alert" className="pb-2 text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}
          <button type="button" onClick={save} disabled={saving || !dirty} className={`${mainBtn} hv-next`}>
            {saving ? <Spinner className="w-5 h-5" /> : <>{draft.enabled && !tariff.enabled ? "Хадгалж асаах" : "Хадгалах"} <FlowIcon name="check" /></>}
          </button>
        </>
      }
    >
      <OrderCard>
        <MenuRow
          icon={Calculator}
          label="Шууд үнэ"
          sub={draft.enabled ? "Апп өөрөө бодно" : "Захиалга бүрд оператор үнэ тогтооно"}
          right={<Switch on={draft.enabled} onChange={(enabled) => setDraft({ ...draft, enabled })} label="Шууд үнэ" />}
        />
        <div className="grid grid-cols-4 px-2 py-3 text-center">
          {PREVIEW_KM.map((km) => (
            <div key={km}>
              <p className="text-[12px] leading-[16px] text-muted-foreground tabular">{km} км</p>
              <p className="text-[15px] leading-[19px] font-bold tabular">₮{priceForKm(draft, km).toLocaleString()}</p>
            </div>
          ))}
        </div>
      </OrderCard>

      {GROUPS.map((g) => (
        <section key={g.title} className="space-y-1.5">
          <SectionTitle>{g.title}</SectionTitle>
          <OrderCard>
            {g.fields.map((f) => (
              <NumberRow key={f.key} label={f.label} hint={f.hint} unit={f.unit} value={draft[f.key]} onChange={(v) => setDraft({ ...draft, [f.key]: v })} />
            ))}
          </OrderCard>
        </section>
      ))}

      <OrderCard>
        <OrderNotice>Зай нь машины замын урт, зам олдохгүй бол шулуун зай × {ROAD_FACTOR}. Км-ийн төлбөрийг ₮{ROUND_TO}-аар дээш бөөрөнхийлнө. Хүргэгч нийт үнийн 80%-ийг авна.</OrderNotice>
      </OrderCard>
    </Sheet>
  );
}

function NumberRow({ label, hint, unit, value, onChange }: { label: ReactNode; hint?: string; unit: string; value: number; onChange: (v: number) => void }) {
  // Бичиж байхад "" болон "2." алга болохгүйн тулд текстээр нь барина
  const [text, setText] = useState(String(value));
  return (
    <label className="flex items-center gap-3 px-3 py-2">
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] leading-[18px] font-semibold">{label}</span>
        {hint && <span className="block mt-0.5 text-[12px] leading-[16px] font-normal text-muted-foreground">{hint}</span>}
      </span>
      <span className="relative shrink-0 w-[118px]">
        <input
          inputMode="decimal"
          value={text}
          onChange={(e) => {
            const t = e.target.value.replace(",", ".").replace(/[^\d.]/g, "");
            setText(t);
            onChange(Number(t) || 0);
          }}
          onBlur={() => setText(String(value))}
          className={`${fieldCls} !min-h-11 !py-2 !pr-9 text-right tabular`}
        />
        <span aria-hidden className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-muted-foreground">{unit}</span>
      </span>
    </label>
  );
}
