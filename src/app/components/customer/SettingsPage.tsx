import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence } from "motion/react";
import { Briefcase, Camera, Home, Lock, LogOut, MapPin, Moon, Plus, Trash2, type LucideIcon } from "lucide-react";
import { Field, Switch, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { MenuRow, SectionTitle } from "../shared/Menu";
import { OrderCard, OrderRow, mainBtn, softBtn, subBtn } from "../shared/OrderCard";
import { PasswordField } from "../shared/PasswordField";
import { PatternLock } from "../shared/PatternLock";
import { PushRow } from "../shared/PushToggle";
import { Sheet } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import { useUndo } from "../shared/Undo";
import { useUser, type SavedAddress, type AccentColor } from "../shared/UserContext";
import { PhoneManage } from "../auth/PhoneVerify";
import { LocationPicker } from "./LocationPicker";
import { authChange } from "../../lib/authApi";
import type { LatLng } from "../../lib/geo";
import { storePhoto } from "../../lib/photo";
import { passwordProblem } from "../../../../server/password";

const ACCENTS: { key: AccentColor; label: string; color: string }[] = [
  { key: "green", label: "Ногоон", color: "#205740" },
  { key: "orange", label: "Улбар шар", color: "#ff6028" },
  { key: "blue", label: "Хөх", color: "#3b82f6" },
  { key: "violet", label: "Ягаан", color: "#a855f7" },
];

const ADDRESS_KIND: Record<SavedAddress["icon"], { icon: LucideIcon; label: string }> = {
  home: { icon: Home, label: "Гэр" },
  work: { icon: Briefcase, label: "Ажил" },
  other: { icon: MapPin, label: "Бусад" },
};
const KINDS = Object.keys(ADDRESS_KIND) as SavedAddress["icon"][];
const fullText = (a: SavedAddress) => [a.address, a.detail].filter(Boolean).join(", ");

/** Хаяг нэмэх, засах. Цэгтэй бол захиалахад байршил нь өөрөө бөглөгдөнө */
function AddressSheet({ value, onClose }: { value: SavedAddress | "new" | null; onClose: () => void }) {
  const { savedAddresses, addAddress, updateAddress, removeAddress, replaceAddresses } = useUser();
  const { offerUndo } = useUndo();
  const editing = value && value !== "new" ? value : null;
  const [kind, setKind] = useState<SavedAddress["icon"]>("home");
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [pos, setPos] = useState<LatLng | undefined>();
  const [mapOpen, setMapOpen] = useState(false);
  useEffect(() => {
    if (!value) return;
    // Шинэ хаягт гэр, ажлаас хараахан хадгалаагүйг нь санал болгоно
    const free = KINDS.find((k) => k === "other" || !savedAddresses.some((a) => a.icon === k)) ?? "other";
    setKind(editing?.icon ?? free);
    setLabel(editing?.label ?? (free === "other" ? "" : ADDRESS_KIND[free].label));
    setAddress(editing ? fullText(editing) : "");
    setPos(editing?.pos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const ready = !!label.trim() && !!address.trim();

  function pickKind(k: SavedAddress["icon"]) {
    setKind(k);
    if (!label.trim() || KINDS.some((x) => ADDRESS_KIND[x].label === label)) setLabel(k === "other" ? "" : ADDRESS_KIND[k].label);
  }

  function save() {
    if (!ready) return;
    const data = { label: label.trim(), address: address.trim(), detail: "", icon: kind, pos };
    if (editing) updateAddress(editing.id, data);
    else addAddress(data);
    onClose();
  }

  function remove() {
    if (!editing) return;
    const prev = savedAddresses;
    removeAddress(editing.id);
    onClose();
    offerUndo(`«${editing.label}» хаяг устгагдлаа`, () => replaceAddresses(prev));
  }

  return (
    <>
      <Sheet
        open={!!value}
        onClose={onClose}
        title={editing ? "Хаяг засах" : "Хаяг нэмэх"}
        subtitle="Захиалахдаа дахин бичихгүй, жагсаалтаас сонгоно"
        footer={
          <div className="flex gap-2">
            {editing && <button type="button" onClick={remove} aria-label="Хаяг устгах" className={`${subBtn} text-destructive`}><Trash2 className="w-5 h-5" /></button>}
            <button type="button" onClick={save} disabled={!ready} className={`${mainBtn} ${ready ? "hv-next" : ""}`}>Хадгалах</button>
          </div>
        }
      >
        <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Хаягийн төрөл">
          {KINDS.map((k) => {
            const { icon: Icon, label: name } = ADDRESS_KIND[k];
            const on = kind === k;
            return (
              <button key={k} type="button" role="radio" aria-checked={on} onClick={() => pickKind(k)} className={`min-h-12 rounded-[12px] text-[14px] leading-[18px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${on ? "bg-primary text-primary-foreground" : "bg-card border border-border"}`}>
                <Icon className="w-4 h-4" /> {name}
              </button>
            );
          })}
        </div>
        <Field label="Нэр" next={!label.trim()}>{(id) => <input id={id} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={30} placeholder="Жишээ: Ээжийн гэр" className={fieldCls} />}</Field>
        <Field label="Хаяг" next={!!label.trim() && !address.trim()}>{(id) => <textarea id={id} rows={2} value={address} onChange={(e) => setAddress(e.target.value)} maxLength={240} placeholder="Баг, байр, орц, тоот" className={`${fieldCls} resize-none`} />}</Field>
        <OrderCard>
          <OrderRow
            n={<MapPin className="w-3.5 h-3.5" strokeWidth={2.2} />}
            label="Газрын зураг дээрх цэг"
            action={<button type="button" onClick={() => setMapOpen(true)} className={softBtn}>{pos ? "Засах" : "Цэг заах"}</button>}
          >
            {pos ? "Хавсаргасан" : <span className="text-[12px] leading-[16px] font-medium">Заавал биш. Цэгтэй бол захиалах нь хурдан.</span>}
          </OrderRow>
        </OrderCard>
      </Sheet>
      <AnimatePresence>
        {mapOpen && (
          <LocationPicker target="to" title="Хаягийн цэгийг заана уу" initial={pos} onPick={(p) => { setPos(p); setMapOpen(false); }} onClose={() => setMapOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
}

/** Нууц үг солих. Хуучин PIN/pattern-тэй хүн түүнийгээ нэг удаа оруулж нууц үгээр солино */
function PasswordSheet({ open, phone, method, onClose, onSaved }: { open: boolean; phone: string; method: string; onClose: () => void; onSaved: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const problem = passwordProblem(next, phone);
  useEffect(() => {
    if (open) { setCurrent(""); setNext(""); setError(""); }
  }, [open]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy || !current || problem) return;
    setBusy(true);
    setError("");
    const r = await authChange(current, next);
    setBusy(false);
    if (r.ok) onSaved();
    else {
      setError(r.error ?? "Хадгалж чадсангүй. Дахин оролдоно уу.");
      if (method === "pattern") setCurrent("");
    }
  }

  const drawing = method === "pattern" && !current;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Нууц үг солих"
      subtitle="Солиход бусад төхөөрөмжөөс гарна"
      footer={!drawing && <button type="submit" form="password-form" disabled={busy || !current || !!problem} className={`${mainBtn} hv-next`}>{busy ? <><Spinner className="w-4 h-4" /> Хадгалж байна</> : "Хадгалах"}</button>}
    >
      <form id="password-form" onSubmit={save} className="space-y-3">
        <input type="hidden" name="username" autoComplete="username" value={phone} readOnly />
        {drawing ? (
          <PatternLock title="Одоогийн pattern" subtitle="Хуучин pattern-аа нэг удаа зурна уу" error={error || undefined} onComplete={(p) => { setError(""); setCurrent(p); }} />
        ) : (
          <>
            {method !== "pattern" && (
              <PasswordField label={method === "pin" ? "Одоогийн PIN" : "Одоогийн нууц үг"} pin={method === "pin"} autoFocus next={!current} value={current} onChange={(v) => { setCurrent(v); setError(""); }} />
            )}
            <PasswordField label="Шинэ нууц үг" isNew next={!!current && !next} value={next} onChange={(v) => { setNext(v); setError(""); }} error={next.length >= 8 && problem ? problem : undefined} />
            {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}
          </>
        )}
      </form>
    </Sheet>
  );
}

interface SettingsPageProps {
  userId: string;
  userName: string;
  userPhone: string;
  /** Супер админ үзэж байна: мэдэгдлийг өөрийн утсанд бүртгэхгүй */
  viewAs?: boolean;
  onLogout: () => void;
  phoneVerified?: boolean | null;
  onPhoneChanged?: (phone: string) => void;
}

export function SettingsPage({ userId, userName, userPhone, viewAs = false, onLogout, phoneVerified = null, onPhoneChanged }: SettingsPageProps) {
  const { photoUrl, setPhotoUrl, theme, toggleTheme, accentColor, setAccentColor, savedAddresses, authMethod, setAuthMethod } = useUser();
  const legacy = authMethod === "pin" || authMethod === "pattern";
  const [address, setAddress] = useState<SavedAddress | "new" | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);

  // ── Профайл зураг ──
  const photoInput = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  async function pickPhoto(file?: File) {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError("");
    try {
      await setPhotoUrl(await storePhoto(file));
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : "Зураг оруулж чадсангүй.");
    } finally {
      setPhotoBusy(false);
      if (photoInput.current) photoInput.current.value = "";
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4 pt-1">
        <button
          type="button"
          onClick={() => photoInput.current?.click()}
          disabled={photoBusy}
          aria-label={photoUrl ? "Профайл зураг солих" : "Профайл зураг оруулах"}
          className="relative shrink-0 w-[72px] h-[72px] rounded-full disabled:opacity-60"
        >
          {photoUrl
            ? <img src={photoUrl} alt="" className="w-full h-full rounded-full object-cover" />
            : <span className="w-full h-full rounded-full bg-secondary text-primary flex items-center justify-center text-[28px] font-bold">{userName[0]}</span>}
          <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-primary text-primary-foreground ring-[3px] ring-background flex items-center justify-center">
            {photoBusy ? <Spinner className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
          </span>
        </button>
        <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
        <div className="min-w-0">
          <h1 className="text-[24px] leading-[30px] tracking-[-0.03em] font-bold break-words">{userName}</h1>
          {photoError && <p role="alert" className="mt-1 text-[12px] leading-[16px] font-medium text-destructive">{photoError}</p>}
        </div>
      </div>

      <OrderCard>
        <PhoneManage phone={userPhone} verified={onPhoneChanged ? phoneVerified : null} onChanged={onPhoneChanged} />
        <MenuRow
          icon={Lock}
          label="Нууц үг"
          sub={<span role="status">{passwordSaved ? "Солигдлоо. Бусад төхөөрөмжөөс гарлаа." : legacy ? "Хуучин PIN, pattern-ийн оронд нууц үг тохируулна уу" : "Нэвтрэхэд ашиглана"}</span>}
          right={<button type="button" onClick={() => { setPasswordSaved(false); setPasswordOpen(true); }} className={softBtn}>{legacy ? "Тохируулах" : "Солих"}</button>}
        />
      </OrderCard>

      <section className="space-y-1.5">
        <SectionTitle>Хадгалсан хаяг</SectionTitle>
        <OrderCard>
          {savedAddresses.map((a) => <MenuRow key={a.id} icon={ADDRESS_KIND[a.icon]?.icon ?? MapPin} label={a.label} sub={fullText(a)} onClick={() => setAddress(a)} />)}
          <MenuRow icon={Plus} label="Хаяг нэмэх" sub={savedAddresses.length ? undefined : "Гэр, ажлаа хадгалбал захиалахдаа дахин бичихгүй"} chevron={false} onClick={() => setAddress("new")} />
        </OrderCard>
      </section>

      <section className="space-y-1.5">
        <SectionTitle>Тохиргоо</SectionTitle>
        <OrderCard>
          {!viewAs && <PushRow role="customer" userId={userId} sub="Захиалгын явц өөрчлөгдөх бүрд" />}
          <MenuRow icon={Moon} label="Харанхуй горим" right={<Switch on={theme === "dark"} onChange={toggleTheme} label="Харанхуй горим" />} />
          <div className="px-3 py-3 space-y-2">
            <p className="text-[14px] leading-[18px] font-semibold">Апп-ын өнгө</p>
            <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Апп-ын өнгө">
              {ACCENTS.map((s) => (
                <button key={s.key} type="button" role="radio" aria-checked={accentColor === s.key} onClick={() => setAccentColor(s.key)} className={`min-h-[68px] rounded-[12px] flex flex-col items-center justify-center gap-1.5 text-[12px] leading-[15px] transition-colors ${accentColor === s.key ? "bg-secondary font-bold" : "font-medium text-muted-foreground hover:bg-secondary/50"}`}>
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: s.color }}>{accentColor === s.key && <FlowIcon name="checkSmall" />}</span>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </OrderCard>
      </section>

      <OrderCard>
        <MenuRow icon={LogOut} label="Гарах" danger chevron={false} onClick={onLogout} />
      </OrderCard>

      <AddressSheet value={address} onClose={() => setAddress(null)} />
      <PasswordSheet
        open={passwordOpen}
        phone={userPhone}
        method={authMethod}
        onClose={() => setPasswordOpen(false)}
        onSaved={() => { setAuthMethod("pass"); setPasswordOpen(false); setPasswordSaved(true); }}
      />
    </div>
  );
}
