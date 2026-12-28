import { useRef, useState } from "react";
import { Bike, Camera, Car, IdCard, Loader2 } from "lucide-react";
import type { CourierDocs } from "../shared/types";
import { BottomBar } from "../shared/Bars";
import { Field, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { MenuRow, SectionTitle } from "../shared/Menu";
import { OrderCard, OrderNotice, chipBtn, mainBtn, softBtn, titleCls } from "../shared/OrderCard";
import { PhotoZoom } from "../shared/OrderFacts";
import { StepPills } from "../shared/StepPills";
import { storePhoto } from "../../lib/photo";
import { VEHICLES, VEHICLE_ICON, docItems, missingDocs, isMotorized, type DocItem, type DocKey, type Vehicle } from "../../lib/vehicles";
import { START_STEPS } from "./CourierStart";

interface CourierDocsFormProps {
  docs: CourierDocs;
  /** Одоогийн тээврийн хэрэгсэл — шаардах баримт үүнээс хамаарна */
  vehicle?: Vehicle;
  /** vehicle-ийг зөвхөн сольсон үед дамжуулна — солиход дахин баталгаажуулна */
  onSave: (docs: CourierDocs & { vehicle?: Vehicle }) => Promise<void>;
}

type PhotoKey = "photoUrl" | "licensePhotoUrl" | "carPhotoUrl";
const PHOTO_KEYS: DocKey[] = ["photoUrl", "licensePhotoUrl", "carPhotoUrl"];
const PLACEHOLDER: Partial<Record<DocKey, string>> = {
  plate: "1234 УБА",
  licenseNo: "82-441907",
  licenseClass: "B",
  licenseExpiry: "2029.04.18",
};

const photoSub = (d: DocItem) =>
  d.private ? "Зөвхөн админ харна" : d.key === "photoUrl" ? "Нүүр тод харагдах зураг" : d.required ? "Заавал" : "Заавал биш";

/**
 * Хүргэгчийн баримт. Шаардлага нь тээврийн хэрэгслээс хамаарна
 * (lib/vehicles.ts): явган, дугуй бол цээж зураг, иргэний үнэмлэх; моторт
 * хэрэгсэлд жолооны үнэмлэх, хэрэгслийн зураг, улсын дугаар.
 * Супер админ шалгаж баталгаажуулах хүртэл захиалгын санал ирэхгүй.
 */
export function CourierDocsForm({ docs, vehicle: initialVehicle, onSave }: CourierDocsFormProps) {
  const [form, setForm] = useState<CourierDocs>(docs);
  const [vehicle, setVehicle] = useState<Vehicle | undefined>(initialVehicle);
  const [busy, setBusy] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refs = {
    photoUrl: useRef<HTMLInputElement>(null),
    licensePhotoUrl: useRef<HTMLInputElement>(null),
    carPhotoUrl: useRef<HTMLInputElement>(null),
  };

  const items = docItems(vehicle);
  const photoItems = items.filter((d) => PHOTO_KEYS.includes(d.key));
  const textItems = items.filter((d) => !PHOTO_KEYS.includes(d.key));
  const text = (key: DocKey, from: CourierDocs = form) => ((from[key] as string | undefined) ?? "").trim();
  const vehicleChanged = vehicle !== initialVehicle;
  const dirty = vehicleChanged || textItems.some((d) => text(d.key) !== text(d.key, docs));
  const verified = docs.verified && !vehicleChanged;
  const waiting = !verified && !dirty && missingDocs(vehicle, form).length === 0;
  // Яг одоо бөглөх зүйл: дутуу эхнийх, бүгд бэлэн бол хадгалах
  const next: DocKey | "vehicle" | "save" | null = !vehicle ? "vehicle"
    : items.find((d) => d.required && !text(d.key))?.key ?? (dirty ? "save" : null);

  /**
   * Моторт ↔ моторгүй хэрэгсэл солиход үнэмлэхийн нүд өөр баримт болно
   * (жолооны ↔ иргэний) — хуучин зургийг хоосолж дахин оруулуулна.
   */
  function chooseVehicle(v: Vehicle) {
    setVehicle(v);
    setForm((f) => ({ ...f, licensePhotoUrl: isMotorized(v) === isMotorized(initialVehicle) ? docs.licensePhotoUrl : "" }));
  }

  async function pick(key: PhotoKey, file?: File) {
    if (!file) return;
    setBusy(key);
    setError("");
    try {
      const url = await storePhoto(file);
      setForm((f) => ({ ...f, [key]: url }));
      // Зургийг шууд хадгална — "Хадгалах" дарахаа мартсан ч алдагдахгүй
      await onSave({ [key]: url });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Зураг хавсаргахад алдаа гарлаа.");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await onSave(vehicleChanged ? { ...form, vehicle } : form);
    } catch {
      setError("Хадгалахад алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {!verified && <StepPills steps={START_STEPS} current={waiting ? 1 : 0} label="Хүргэгч болох алхам" />}
      <h1 className={`${titleCls} pb-0.5`}>{verified ? "Таны баримт" : waiting ? "Админ шалгаж байна" : "Баримтаа оруулна уу"}</h1>

      <OrderCard>
        <OrderNotice title={verified ? "Баталгаажсан" : waiting ? "Та хүлээхэд болно" : undefined}>
          {verified ? "Та захиалга авах бүрэн эрхтэй."
            : waiting ? "Баримт бүрэн. Баталгаажмагц утсанд тань мэдэгдэнэ."
            : docs.verified ? "Хэрэгслээ солибол админ дахин шалгаж баталгаажуулна."
            : "Зураг оруулмагц өөрөө хадгалагдана. Бүрэн болмогц админ шалгана."}
        </OrderNotice>
        {photoItems.map((d) => {
          const key = d.key as PhotoKey;
          const url = form[key];
          const choose = () => refs[key].current?.click();
          return (
            <div key={key}>
              <input ref={refs[key]} type="file" accept="image/*" capture={key === "photoUrl" ? "user" : "environment"} className="hidden" onChange={(e) => pick(key, e.target.files?.[0])} />
              <MenuRow
                icon={key === "photoUrl" ? Camera : key === "licensePhotoUrl" ? IdCard : vehicle === "дугуй" ? Bike : Car}
                label={d.label}
                sub={busy === key ? "Хавсаргаж байна" : url && !d.private ? "Хавсаргасан" : photoSub(d)}
                right={url ? (
                  <span className="shrink-0 flex items-center gap-2">
                    <PhotoZoom src={url} alt={d.label} className="w-14 h-11 rounded-[11px]" />
                    <button type="button" onClick={choose} disabled={busy !== null} className={chipBtn} aria-label={`${d.label} солих`}>{busy === key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Солих"}</button>
                  </span>
                ) : (
                  <button type="button" onClick={choose} disabled={busy !== null} className={`${softBtn} min-w-[72px] ${next === key ? "hv-next" : ""}`} aria-label={`${d.label} авах`}>
                    {busy === key ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Camera className="w-4 h-4" /> Авах</>}
                  </button>
                )}
              />
            </div>
          );
        })}
      </OrderCard>
      {error && <p role="alert" className="px-1 text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}

      <section className="space-y-2 pt-2">
        <SectionTitle>Юугаар хүргэх вэ?</SectionTitle>
        <div role="radiogroup" aria-label="Юугаар хүргэх вэ?" className={`grid grid-cols-3 gap-2 rounded-[14px] ${next === "vehicle" ? "hv-next" : ""}`}>
          {VEHICLES.map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={vehicle === v}
              onClick={() => chooseVehicle(v)}
              className={`min-h-[68px] px-1 rounded-[14px] border flex flex-col items-center justify-center gap-1.5 text-[13px] leading-[17px] font-semibold first-letter:uppercase transition-colors ${
                vehicle === v ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border hover:bg-secondary/50"
              }`}
            >
              <span aria-hidden className="text-[20px] leading-none">{VEHICLE_ICON[v]}</span>
              <span className="first-letter:uppercase">{v}</span>
            </button>
          ))}
        </div>
      </section>

      {textItems.length > 0 && (
        <section className="space-y-3 pt-2">
          <SectionTitle>Дугаар, үнэмлэх</SectionTitle>
          {textItems.map((d) => (
            <Field key={d.key} label={d.label} optional={!d.required} next={next === d.key}>
              {(id) => (
                <input id={id} value={(form[d.key] as string | undefined) ?? ""} onChange={(e) => setForm({ ...form, [d.key]: e.target.value })} placeholder={PLACEHOLDER[d.key]} className={fieldCls} />
              )}
            </Field>
          ))}
        </section>
      )}

      {dirty && (
        <BottomBar above>
          <button type="button" onClick={save} disabled={saving} className={`${mainBtn} ${next === "save" ? "hv-next" : ""}`}>
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Хадгалах <FlowIcon name="check" /></>}
          </button>
        </BottomBar>
      )}
    </>
  );
}
