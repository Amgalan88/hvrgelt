import { useState } from "react";
import { Calculator, Eye, Landmark, PackageCheck } from "lucide-react";
import { Field, Switch, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { MenuRow } from "../shared/Menu";
import { OrderCard, mainBtn, titleCls } from "../shared/OrderCard";
import { Sheet, useLast } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import type { Tariff } from "../../lib/pricing";
import { TariffSettings } from "./TariffSettings";

interface AdminSettingsProps {
  ordersOpen: boolean;
  onSetOrdersOpen: (open: boolean) => void;
  tariff: Tariff;
  onUpdateTariff: (t: Tariff) => Promise<void>;
  bankInfo: string;
  onUpdateBankInfo: (value: string) => void | Promise<void>;
  onViewAs: () => void;
}

export function AdminSettings({ ordersOpen, onSetOrdersOpen, tariff, onUpdateTariff, bankInfo, onUpdateBankInfo, onViewAs }: AdminSettingsProps) {
  const [editing, setEditing] = useState<"tariff" | "bank" | null>(null);
  return (
    <>
      <h1 className={`${titleCls} pb-0.5`}>Тохиргоо</h1>
      <OrderCard>
        <MenuRow
          icon={PackageCheck}
          label="Захиалга авах"
          sub={ordersOpen ? "Захиалагч захиалга өгч болно" : "Захиалагч захиалга өгч чадахгүй"}
          right={<Switch on={ordersOpen} onChange={onSetOrdersOpen} label="Захиалга авах" hint={!ordersOpen} />}
        />
        <MenuRow icon={Calculator} label="Шууд үнэ" sub={tariff.enabled ? `Асаалттай · суурь ₮${tariff.base.toLocaleString()}` : "Унтраалттай, үнийг оператор тогтооно"} onClick={() => setEditing("tariff")} />
        <MenuRow icon={Landmark} label="Банкны мэдээлэл" sub={bankInfo.trim().split("\n")[0] || "Оруулаагүй"} onClick={() => setEditing("bank")} />
      </OrderCard>
      <OrderCard>
        <MenuRow icon={Eye} label="Бусдын дэлгэцийг үзэх" sub="Захиалагч, хүргэгч, оператор, газрын нүдээр" onClick={onViewAs} />
      </OrderCard>
      <TariffSettings open={editing === "tariff"} tariff={tariff} onSave={onUpdateTariff} onClose={() => setEditing(null)} />
      <BankForm open={editing === "bank"} value={bankInfo} onSave={onUpdateBankInfo} onClose={() => setEditing(null)} />
    </>
  );
}

function BankForm(props: { open: boolean; value: string; onSave: (value: string) => void | Promise<void>; onClose: () => void }) {
  const [last, key] = useLast(props.open || null);
  return last ? <BankFields key={key} {...props} /> : null;
}

function BankFields({ open, value, onSave, onClose }: { open: boolean; value: string; onSave: (value: string) => void | Promise<void>; onClose: () => void }) {
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await onSave(draft.trim());
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Хадгалж чадсангүй. Дахин оролдоно уу.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Банкны мэдээлэл"
      subtitle="Захиалагч төлбөр хийх үедээ яг ингэж харна."
      footer={<button type="button" onClick={save} disabled={saving || draft.trim() === value.trim()} className={`${mainBtn} hv-next`}>{saving ? <Spinner className="w-5 h-5" /> : <>Хадгалах <FlowIcon name="check" /></>}</button>}
    >
      <Field label="Данс, утас" error={error} next={!draft.trim()}>
        {(id) => <textarea id={id} value={draft} onChange={(e) => setDraft(e.target.value)} rows={5} placeholder={"Банк: Хаан банк\nДанс: 5001234567\nНэр: Б. Болд"} className={`${fieldCls} resize-none`} />}
      </Field>
    </Sheet>
  );
}
