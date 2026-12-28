import { useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { ImagePlus, KeyRound, MapPin, Pencil, Plus, QrCode, Trash2 } from "lucide-react";
import { PASSWORD_MIN } from "../../../../server/password";
import { LocationPicker } from "../customer/LocationPicker";
import { PARTNER_CATEGORIES, PARTNER_EMOJIS, type Partner, type PartnerCategory } from "../customer/partners";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { Field, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { MenuRow } from "../shared/Menu";
import { OrderCard, OrderNotice, chipBtn, mainBtn, softBtn, titleCls } from "../shared/OrderCard";
import { PhotoZoom } from "../shared/OrderFacts";
import { RowAction } from "../shared/OrderListRow";
import { PasswordField } from "../shared/PasswordField";
import { Sheet, useLast } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import { cloudinaryConfigured, uploadToCloudinary } from "../../lib/cloudinary";
import { PersonRow, SearchField } from "./AdminPeople";

interface AdminPartnersProps {
  partners: Partner[];
  onAdd: (data: Omit<Partner, "id">) => void | Promise<void>;
  onUpdate: (id: string, data: Partial<Omit<Partner, "id">>) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
  onSetLocation: (id: string, pos: { lat: number; lng: number } | null) => Promise<void>;
  onSaveAccess: (id: string, data: { phone?: string; authKey?: string }) => Promise<void>;
}

/** Газрууд: байршилгүй нь эхэнд, яг юу дутууг нь заана */
export function AdminPartners({ partners, onAdd, onUpdate, onDelete, onSetLocation, onSaveAccess }: AdminPartnersProps) {
  const [cat, setCat] = useState<PartnerCategory | null>(null);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<{ item?: Partner } | null>(null);
  const [locId, setLocId] = useState<string | null>(null);
  const [locError, setLocError] = useState("");

  const q = query.trim().toLowerCase();
  const noLocation = partners.filter((p) => p.lat == null).length;
  const list = partners
    .filter((p) => (q ? p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q) : !cat || p.category === cat))
    .sort((a, b) => Number(a.lat != null) - Number(b.lat != null));
  const loc = partners.find((p) => p.id === locId);
  const locate = (id: string) => { setLocError(""); setLocId(id); };

  return (
    <>
      <div className="flex items-center justify-between gap-3 pb-0.5">
        <h1 className={titleCls}>Газрууд</h1>
        <button type="button" onClick={() => setForm({})} className={`${softBtn} ${partners.length ? "" : "hv-next"}`}><Plus className="w-4 h-4" /> Газар нэмэх</button>
      </div>
      {noLocation > 0 && <OrderCard><OrderNotice title={`${noLocation} газар байршилгүй`}>Газрын зурагт цэгийг нь заавал захиалагчид зам, үнэ шууд бодогдоно.</OrderNotice></OrderCard>}
      {partners.length > 6 && <SearchField value={query} onChange={setQuery} placeholder="Газар хайх" />}
      {!q && partners.length > 1 && (
        <div className="-mx-6 px-6 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[null, ...PARTNER_CATEGORIES.map((c) => c.key)].map((k) => (
            <button key={k ?? "all"} type="button" aria-pressed={cat === k} onClick={() => setCat(k)} className={`shrink-0 min-h-11 px-3.5 rounded-[12px] border text-[13px] leading-[17px] font-semibold transition-colors ${cat === k ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border hover:bg-secondary/50"}`}>{k ?? "Бүгд"}</button>
          ))}
        </div>
      )}
      <OrderCard>
        {list.length === 0 && <OrderNotice>{q || cat ? "Тохирох газар алга." : "Газар нэмээгүй байна."}</OrderNotice>}
        {list.map((p, i) => (
          <PersonRow
            key={p.id}
            mark={p.image ? <img src={p.image} alt="" className="w-7 h-7 rounded-[9px] object-cover" /> : <span className="text-[15px]">{p.emoji}</span>}
            name={p.name}
            sub={[p.category, p.address].filter(Boolean).join(" · ")}
            onOpen={() => setOpenId(p.id)}
            action={p.lat == null && <RowAction next={i === 0} onClick={() => locate(p.id)}>Цэг заах</RowAction>}
          />
        ))}
      </OrderCard>

      <PartnerPanel
        partner={partners.find((p) => p.id === openId) ?? null}
        onClose={() => setOpenId(null)}
        onEdit={(item) => setForm({ item })}
        onLocate={locate}
        onDelete={onDelete}
        onSaveAccess={onSaveAccess}
      />
      <PartnerForm target={form} onClose={() => setForm(null)} onSave={(item, data) => (item ? onUpdate(item.id, data) : onAdd(data))} />
      <AnimatePresence>
        {loc && (
          <LocationPicker
            target="from"
            title={loc.name}
            initial={loc.lat != null && loc.lng != null ? { lat: loc.lat, lng: loc.lng } : null}
            initialQuery={loc.name}
            error={locError}
            onPick={async (pos) => {
              try {
                await onSetLocation(loc.id, pos);
                setLocId(null);
              } catch (e) {
                setLocError(e instanceof Error ? e.message : "Хадгалж чадсангүй.");
              }
            }}
            onClose={() => setLocId(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

interface PartnerPanelProps {
  partner: Partner | null;
  onClose: () => void;
  onEdit: (p: Partner) => void;
  onLocate: (id: string) => void;
  onDelete: (id: string) => void | Promise<void>;
  onSaveAccess: (id: string, data: { phone?: string; authKey?: string }) => Promise<void>;
}

function PartnerPanel({ partner, onClose, onEdit, onLocate, onDelete, onSaveAccess }: PartnerPanelProps) {
  const [p] = useLast(partner);
  const [asking, setAsking] = useState(false);
  const [access, setAccess] = useState<Partner | null>(null);
  const [error, setError] = useState("");
  if (!p) return null;
  async function remove() {
    setError("");
    try {
      await onDelete(p!.id);
      onClose();
    } catch {
      setError("Устгаж чадсангүй. Дахин оролдоно уу.");
    }
  }
  return (
    <Sheet open={!!partner} onClose={onClose} title={p.name} subtitle={[p.category, p.address, p.detail].filter(Boolean).join(" · ")}>
      {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}
      <OrderCard>
        <MenuRow
          icon={MapPin}
          label="Байршил"
          sub={p.lat != null ? "Газрын зурагт заасан" : "Заагаагүй"}
          right={<button type="button" onClick={() => onLocate(p.id)} className={`${softBtn} ${p.lat == null ? "hv-next" : ""}`}>{p.lat != null ? "Засах" : "Цэг заах"}</button>}
        />
        <MenuRow
          icon={KeyRound}
          label="Нэвтрэх эрх"
          sub={p.phone ? <span className="tabular">{p.phone}</span> : "Өгөөгүй. Өгвөл бараагаа өөрөө оруулна."}
          right={<button type="button" onClick={() => setAccess(p)} className={`${softBtn} ${p.lat != null && !p.phone ? "hv-next" : ""}`}>{p.phone ? "Солих" : "Эрх өгөх"}</button>}
        />
        <MenuRow icon={QrCode} label="Барааны төлбөрийн QR" sub={p.paymentQrUrl ? "Байршуулсан" : "Газар өөрөө байршуулна"} right={p.paymentQrUrl && <PhotoZoom src={p.paymentQrUrl} alt="Барааны төлбөрийн QR" className="w-11 h-11 rounded-[11px] bg-white" />} />
      </OrderCard>
      <OrderCard>
        <MenuRow icon={Pencil} label="Мэдээлэл засах" onClick={() => onEdit(p)} />
        <MenuRow icon={Trash2} label="Устгах" danger chevron={false} onClick={() => setAsking(true)} />
      </OrderCard>
      <ConfirmDialog
        open={asking}
        title={`${p.name} устгах уу?`}
        body="Газар, түүний барааны жагсаалт апп-аас бүрмөсөн алга болно."
        confirmLabel="Тийм, устгах"
        cancelLabel="Үгүй"
        onConfirm={() => void remove()}
        onClose={() => setAsking(false)}
      />
      <AccessForm partner={access} onSave={onSaveAccess} onClose={() => setAccess(null)} />
    </Sheet>
  );
}

/** Газар өөрөө бараагаа оруулахын тулд утас, нууц үгтэй байна */
function AccessForm({ partner, onSave, onClose }: { partner: Partner | null; onSave: PartnerPanelProps["onSaveAccess"]; onClose: () => void }) {
  const [last, key] = useLast(partner);
  if (!last) return null;
  return <AccessFields key={key} partner={last} open={!!partner} onSave={onSave} onClose={onClose} />;
}

function AccessFields({ partner, open, onSave, onClose }: { partner: Partner; open: boolean; onSave: PartnerPanelProps["onSaveAccess"]; onClose: () => void }) {
  const [phone, setPhone] = useState(partner.phone ?? "");
  const [pass, setPass] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const phoneOk = phone.replace(/\D/g, "").length === 8;
  const passOk = pass.trim() ? pass.trim().length >= PASSWORD_MIN : !!partner.phone;
  const dirty = !!pass.trim() || phone.trim() !== partner.phone;
  async function save() {
    if (saving || !phoneOk || !passOk || !dirty) return;
    setSaving(true);
    setError("");
    try {
      await onSave(partner.id, { phone: phone.trim(), authKey: pass.trim() || undefined });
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
      z={60}
      title="Нэвтрэх эрх"
      subtitle={`${partner.name} энэ дугаараар нэвтэрч бараа, төлбөрийн QR-аа удирдана.`}
      footer={<button type="button" onClick={save} disabled={saving || !phoneOk || !passOk || !dirty} className={`${mainBtn} hv-next`}>{saving ? <Spinner className="w-5 h-5" /> : <>Хадгалах <FlowIcon name="check" /></>}</button>}
    >
      <Field label="Утасны дугаар" next={!phoneOk} error={error}>
        {(id) => <input id={id} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="numeric" placeholder="99112233" className={fieldCls} />}
      </Field>
      <PasswordField label={partner.phone ? "Шинэ нууц үг (солих бол)" : "Нууц үг"} value={pass} onChange={setPass} isNew next={phoneOk && !passOk} />
    </Sheet>
  );
}

type FormTarget = { item?: Partner };

function PartnerForm({ target, onSave, onClose }: { target: FormTarget | null; onSave: (item: Partner | undefined, data: Omit<Partner, "id">) => void | Promise<void>; onClose: () => void }) {
  const [last, key] = useLast(target);
  if (!last) return null;
  return <PartnerFields key={key} item={last.item} open={!!target} onSave={onSave} onClose={onClose} />;
}

function PartnerFields({ item, open, onSave, onClose }: { item?: Partner; open: boolean; onSave: (item: Partner | undefined, data: Omit<Partner, "id">) => void | Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState<PartnerCategory>(item?.category ?? "Карго");
  const [emoji, setEmoji] = useState(item?.emoji ?? "📦");
  const [address, setAddress] = useState(item?.address ?? "");
  const [detail, setDetail] = useState(item?.detail ?? "");
  const [area, setArea] = useState(item?.area ?? "Дархан");
  const [image, setImage] = useState(item?.image ?? "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const ready = !!name.trim() && !!address.trim();

  async function pickImage(file?: File) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      setImage(await uploadToCloudinary(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Зураг оруулж чадсангүй.");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!ready || saving || uploading) return;
    setSaving(true);
    setError("");
    try {
      await onSave(item, { name: name.trim(), category, emoji, address: address.trim(), detail: detail.trim(), area: area.trim(), image: image || undefined });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Хадгалж чадсангүй. Дахин оролдоно уу.");
    } finally {
      setSaving(false);
    }
  }

  const pickCls = (on: boolean) => `min-h-11 rounded-[12px] border font-semibold transition-colors ${on ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border hover:bg-secondary/50"}`;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      z={60}
      title={item ? "Газар засах" : "Газар нэмэх"}
      footer={<button type="button" onClick={save} disabled={!ready || saving || uploading} className={`${mainBtn} hv-next`}>{saving ? <Spinner className="w-5 h-5" /> : <>Хадгалах <FlowIcon name="check" /></>}</button>}
    >
      <Field label="Нэр" next={!name.trim()}>
        {(id) => <input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Дархан бүсийн карго" className={fieldCls} />}
      </Field>
      <div className="space-y-1.5">
        <p className="text-[13px] leading-[17px] font-bold">Ангилал</p>
        <div role="radiogroup" aria-label="Ангилал" className="grid grid-cols-3 gap-1.5">
          {PARTNER_CATEGORIES.map((c) => <button key={c.key} type="button" role="radio" aria-checked={category === c.key} onClick={() => setCategory(c.key)} className={`${pickCls(category === c.key)} px-1 text-[13px] leading-[17px]`}>{c.key}</button>)}
        </div>
      </div>
      <Field label="Хаяг" next={!!name.trim() && !address.trim()}>
        {(id) => <input id={id} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Дархан, 9-р баг" className={fieldCls} />}
      </Field>
      <Field label="Дэлгэрэнгүй хаяг" optional>
        {(id) => <input id={id} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Гол гудамж 4, 1 давхар" className={fieldCls} />}
      </Field>
      <Field label="Хот, бүс" optional>
        {(id) => <input id={id} value={area} onChange={(e) => setArea(e.target.value)} placeholder="Дархан" className={fieldCls} />}
      </Field>
      <OrderCard>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void pickImage(e.target.files?.[0])} />
        <MenuRow
          icon={ImagePlus}
          label="Зураг"
          sub={uploading ? "Оруулж байна" : image ? "Оруулсан" : cloudinaryConfigured() ? "Заавал биш" : "Зураг хадгалах тохиргоо хийгдээгүй"}
          right={image ? (
            <span className="shrink-0 flex items-center gap-2">
              <PhotoZoom src={image} alt={name || "Газрын зураг"} className="w-14 h-11 rounded-[11px]" />
              <button type="button" onClick={() => setImage("")} className={chipBtn}>Хасах</button>
            </span>
          ) : <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading || !cloudinaryConfigured()} className={softBtn}>{uploading ? <Spinner className="w-4 h-4" /> : "Сонгох"}</button>}
        />
      </OrderCard>
      {!image && (
        <div className="space-y-1.5">
          <p className="text-[13px] leading-[17px] font-bold">Зураггүй үед харагдах тэмдэг</p>
          <div role="radiogroup" aria-label="Тэмдэг" className="grid grid-cols-6 gap-1.5">
            {PARTNER_EMOJIS.map((e) => <button key={e} type="button" role="radio" aria-checked={emoji === e} aria-label={e} onClick={() => setEmoji(e)} className={`${pickCls(emoji === e)} text-[20px] leading-none`}>{e}</button>)}
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}
    </Sheet>
  );
}
