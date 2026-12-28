import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import type { PartnerProduct } from "../shared/types";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { Field, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { MenuRow } from "../shared/Menu";
import { OrderCard, chipBtn, mainBtn, quietBtn, softBtn } from "../shared/OrderCard";
import { PhotoZoom } from "../shared/OrderFacts";
import { Sheet, useLast } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import { storePhoto } from "../../lib/photo";

export type ProductData = Pick<PartnerProduct, "name" | "price" | "unit" | "imageUrl">;
type Target = { item?: PartnerProduct };

interface ProductFormProps {
  target: Target | null;
  onSave: (item: PartnerProduct | undefined, data: ProductData) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

/** Бараа нэмэх, засах */
export function ProductForm({ target, ...rest }: ProductFormProps) {
  const [last, key] = useLast(target);
  if (!last) return null;
  return <Fields key={key} item={last.item} open={!!target} {...rest} />;
}

function Fields({ item, open, onSave, onDelete, onClose }: Omit<ProductFormProps, "target"> & { item?: PartnerProduct; open: boolean }) {
  const [name, setName] = useState(item?.name ?? "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [unit, setUnit] = useState(item?.unit ?? "ш");
  const [imageUrl, setImageUrl] = useState(item?.imageUrl);
  const [busy, setBusy] = useState<"image" | "save" | null>(null);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const amount = parseInt(price, 10) || 0;
  const dirty = !item || name.trim() !== item.name || amount !== item.price || (unit.trim() || "ш") !== item.unit || imageUrl !== item.imageUrl;
  const ready = !!name.trim() && amount > 0 && dirty;

  async function run(kind: "image" | "save", job: () => Promise<void>, failed: string) {
    if (busy) return;
    setBusy(kind);
    setError("");
    try {
      await job();
    } catch {
      setError(failed);
    } finally {
      setBusy(null);
    }
  }
  const pick = (file?: File) => file && run("image", async () => setImageUrl(await storePhoto(file)), "Зураг оруулж чадсангүй. Дахин оролдоно уу.");
  const save = () => run("save", async () => {
    await onSave(item, { name: name.trim(), price: amount, unit: unit.trim() || "ш", imageUrl });
    onClose();
  }, "Хадгалж чадсангүй. Дахин оролдоно уу.");

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={item ? "Бараа засах" : "Бараа нэмэх"}
      footer={<button type="button" onClick={() => void save()} disabled={!ready || !!busy} className={`${mainBtn} hv-next`}>{busy === "save" ? <Spinner className="w-5 h-5" /> : <>Хадгалах <FlowIcon name="check" /></>}</button>}
    >
      <Field label="Барааны нэр" next={!name.trim()}>
        {(id) => <input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Сүү 1 л" className={fieldCls} />}
      </Field>
      <div className="grid grid-cols-[minmax(0,1fr)_110px] gap-2">
        <Field label="Үнэ, ₮" next={!!name.trim() && !amount}>
          {(id) => <input id={id} value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 9))} inputMode="numeric" placeholder="3500" className={`${fieldCls} tabular`} />}
        </Field>
        <Field label="Нэгж">
          {(id) => <input id={id} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="ш" className={fieldCls} />}
        </Field>
      </div>
      <OrderCard>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        <MenuRow
          icon={ImagePlus}
          label="Зураг"
          sub={busy === "image" ? "Оруулж байна" : imageUrl ? "Оруулсан" : "Заавал биш. Зурагтай бараа амархан олдоно."}
          right={imageUrl ? (
            <span className="shrink-0 flex items-center gap-2">
              <PhotoZoom src={imageUrl} alt={name || "Барааны зураг"} className="w-14 h-11 rounded-[11px]" />
              <button type="button" onClick={() => setImageUrl(undefined)} className={chipBtn}>Хасах</button>
            </span>
          ) : <button type="button" onClick={() => fileRef.current?.click()} disabled={!!busy} className={softBtn}>{busy === "image" ? <Spinner className="w-4 h-4" /> : "Сонгох"}</button>}
        />
      </OrderCard>
      {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}
      {item && <button type="button" onClick={() => setAsking(true)} className={quietBtn}><Trash2 className="w-4 h-4" /> Бараа устгах</button>}
      <ConfirmDialog
        open={asking}
        title="Бараа устгах уу?"
        body={`${name || "Бараа"} жагсаалтаас бүрмөсөн устна. Түр дууссан бол унтраахад хангалттай.`}
        confirmLabel="Тийм, устгах"
        cancelLabel="Үгүй"
        onConfirm={() => { if (item) void run("save", async () => { await onDelete(item.id); onClose(); }, "Устгаж чадсангүй. Дахин оролдоно уу."); }}
        onClose={() => setAsking(false)}
      />
    </Sheet>
  );
}
