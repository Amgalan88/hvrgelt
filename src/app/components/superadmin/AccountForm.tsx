import { useState } from "react";
import { PASSWORD_MIN } from "../../../../server/password";
import { Field, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { mainBtn } from "../shared/OrderCard";
import { PasswordField } from "../shared/PasswordField";
import { Sheet, useLast } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import type { CourierAccount, OperatorAccount } from "../shared/store";
import { VEHICLES, VEHICLE_ICON, type Vehicle } from "../../lib/vehicles";

export interface AccountData { name: string; username: string; password: string; phone: string; vehicle: Vehicle }
export type AccountTarget = { kind: "operator"; item?: OperatorAccount } | { kind: "courier"; item?: CourierAccount };

const digits = (s: string) => s.replace(/\D/g, "");

/** Оператор, хүргэгч нэмэх ба засах нэг маягт. Засахад зөвхөн өөрчилсөн талбарыг илгээнэ */
export function AccountForm({ target, onSave, onClose }: {
  target: AccountTarget | null;
  onSave: (target: AccountTarget, data: Partial<AccountData>) => void | Promise<void>;
  onClose: () => void;
}) {
  const [last, key] = useLast(target);
  if (!last) return null;
  return <Form key={key} target={last} open={!!target} onSave={onSave} onClose={onClose} />;
}

function Form({ target, open, onSave, onClose }: { target: AccountTarget; open: boolean; onSave: (target: AccountTarget, data: Partial<AccountData>) => void | Promise<void>; onClose: () => void }) {
  const { kind, item } = target;
  const [name, setName] = useState(item?.name ?? "");
  const [username, setUsername] = useState(item?.username ?? "");
  // Засахдаа хоосон үлдээвэл нууц үг өөрчлөгдөхгүй (хадгалсан утга шифрлэгдсэн)
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState(item?.phone ?? "");
  const [vehicle, setVehicle] = useState<Vehicle>(target.kind === "courier" && target.item ? target.item.vehicle : "мопед");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const ok = {
    name: name.trim().length > 1,
    phone: digits(phone).length === 8,
    username: username.trim().length > 1,
    password: password ? password.length >= PASSWORD_MIN : !!item,
  };
  const missing = (["name", "phone", "username", "password"] as const).find((k) => !ok[k]);
  const all: AccountData = { name: name.trim(), username: username.trim(), password, phone: phone.trim(), vehicle };
  // Дугаар дамжуулахад баталгаажуулалт цэвэрлэгддэг тул өөрчлөгдсөн үед л илгээнэ
  const changed: Partial<AccountData> = !item ? all : {
    ...(all.name !== item.name && { name: all.name }),
    ...(all.username !== item.username && { username: all.username }),
    ...(digits(all.phone) !== digits(item.phone) && { phone: all.phone }),
    ...(password && { password }),
    ...(target.kind === "courier" && vehicle !== target.item?.vehicle && { vehicle }),
  };
  const dirty = Object.keys(changed).length > 0;
  const next = item ? null : missing;

  async function save() {
    if (missing || !dirty || saving) return;
    setSaving(true);
    setError("");
    try {
      await onSave(target, changed);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Хадгалж чадсангүй. Дахин оролдоно уу.");
    } finally {
      setSaving(false);
    }
  }

  const who = kind === "operator" ? "Оператор" : "Хүргэгч";
  return (
    <Sheet
      open={open}
      onClose={onClose}
      z={60}
      title={item ? `${who} засах` : `${who} нэмэх`}
      subtitle={item ? undefined : "Нэвтрэх нэр, нэг удаагийн нууц үгийг өөрт нь хэлнэ. Анх нэвтрэхдээ солино."}
      footer={
        <button type="button" onClick={save} disabled={!!missing || !dirty || saving} className={`${mainBtn} hv-next`}>
          {saving ? <Spinner className="w-5 h-5" /> : <>Хадгалах <FlowIcon name="check" /></>}
        </button>
      }
    >
      <Field label="Овог, нэр" next={next === "name"}>
        {(id) => <input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Б. Мөнхбат" autoComplete="off" className={fieldCls} />}
      </Field>
      <Field label="Утасны дугаар" next={next === "phone"}>
        {(id) => <input id={id} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="99112233" type="tel" inputMode="numeric" autoComplete="off" className={fieldCls} />}
      </Field>
      <Field label="Нэвтрэх нэр" next={next === "username"}>
        {(id) => <input id={id} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="munkhbat" autoCapitalize="none" autoComplete="off" className={fieldCls} />}
      </Field>
      <PasswordField label={item ? "Шинэ нэг удаагийн нууц үг (солих бол)" : "Нэг удаагийн нууц үг"} value={password} onChange={setPassword} isNew next={next === "password"} />
      {kind === "courier" && (
        <div className="space-y-1.5">
          <p className="text-[13px] leading-[17px] font-bold">Тээврийн хэрэгсэл</p>
          <div role="radiogroup" aria-label="Тээврийн хэрэгсэл" className="grid grid-cols-3 gap-2">
            {VEHICLES.map((v) => (
              <button key={v} type="button" role="radio" aria-checked={vehicle === v} onClick={() => setVehicle(v)} className={`min-h-[60px] px-1 rounded-[14px] border flex flex-col items-center justify-center gap-1 text-[13px] leading-[17px] font-semibold transition-colors ${vehicle === v ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border hover:bg-secondary/50"}`}>
                <span aria-hidden className="text-[18px] leading-none">{VEHICLE_ICON[v]}</span>
                <span className="first-letter:uppercase">{v}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}
    </Sheet>
  );
}
