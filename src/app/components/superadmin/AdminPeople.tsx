import { useState, type ReactNode } from "react";
import { AtSign, BadgeX, CalendarDays, Camera, Car, ChevronRight, IdCard, KeyRound, Pencil, Phone, Plus, Power, Search, Trash2 } from "lucide-react";
import { Segment } from "../shared/Bars";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { Switch, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { MenuRow } from "../shared/Menu";
import { OrderCard, OrderNotice, RowNumber, mainBtn, quietBtn, softBtn, titleCls } from "../shared/OrderCard";
import { PhotoZoom } from "../shared/OrderFacts";
import { RowAction } from "../shared/OrderListRow";
import { StatusChip } from "../shared/orderStatus";
import { Sheet, useLast } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import type { CourierAccount, CustomerAccount, OperatorAccount } from "../shared/store";
import { VEHICLE_ICON, docItems, missingDocs } from "../../lib/vehicles";
import { AccountForm, type AccountData, type AccountTarget } from "./AccountForm";

/** Баримтаа бүрэн оруулсан, баталгаажаагүй хүргэгч */
export const isPending = (c: CourierAccount) => !c.verified && missingDocs(c.vehicle, c).length === 0;

export type PeopleSeg = "couriers" | "operators" | "customers";
type Person = { kind: "courier"; item: CourierAccount } | { kind: "operator"; item: OperatorAccount } | { kind: "customer"; item: CustomerAccount };

const PAGE = 50;

/** Жагсаалтын нэг мөр: дарахад дэлгэрэнгүй нээгдэнэ */
export function PersonRow({ mark, name, sub, onOpen, chip, action }: { mark: ReactNode; name: string; sub: ReactNode; onOpen: () => void; chip?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 hover:bg-secondary/40 transition-colors">
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 min-h-11 flex items-center gap-2.5 text-left">
        <RowNumber n={mark} />
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] leading-[18px] font-semibold truncate">{name}</span>
          <span className="block mt-0.5 text-[12px] leading-[16px] font-normal text-muted-foreground truncate">{sub}</span>
        </span>
        {chip}
        {!action && <ChevronRight aria-hidden className="shrink-0 w-4 h-4 text-muted-foreground" />}
      </button>
      {action}
    </div>
  );
}

const courierSub = (c: CourierAccount) => `${c.vehicle} · ${c.phone}`;
export const courierMark = (c: CourierAccount) => <span className="text-[15px]">{VEHICLE_ICON[c.vehicle] ?? c.name[0]}</span>;

interface AdminPeopleProps {
  seg: PeopleSeg;
  onSeg: (seg: PeopleSeg) => void;
  operators: OperatorAccount[];
  couriers: CourierAccount[];
  customers: CustomerAccount[];
  onOpen: (person: Person) => void;
  onAdd: (kind: "operator" | "courier") => void;
}

/** Хүргэгч, оператор, хэрэглэгчийн жагсаалт */
export function AdminPeople({ seg, onSeg, operators, couriers, customers, onOpen, onAdd }: AdminPeopleProps) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const q = query.trim().toLowerCase();
  const match = (x: { name: string; phone: string }) => !q || x.name.toLowerCase().includes(q) || x.phone.includes(q);
  const pending = couriers.filter(isPending).length;
  const list = { couriers, operators, customers }[seg];

  const rows = seg === "couriers"
    ? [...couriers].filter(match).sort((a, b) => Number(isPending(b)) - Number(isPending(a))).map((c, i) => (
      <PersonRow
        key={c.id}
        mark={courierMark(c)}
        name={c.name}
        sub={courierSub(c)}
        onOpen={() => onOpen({ kind: "courier", item: c })}
        chip={!isPending(c) && <StatusChip tone={!c.active ? "cancelled" : c.verified ? "done" : "wait"}>{!c.active ? "Хаалттай" : c.verified ? "Баталгаажсан" : "Баримт дутуу"}</StatusChip>}
        action={isPending(c) && <RowAction next={i === 0} onClick={() => onOpen({ kind: "courier", item: c })}>Шалгах</RowAction>}
      />
    ))
    : seg === "operators"
      ? operators.filter(match).map((o) => (
        <PersonRow key={o.id} mark={o.name[0]} name={o.name} sub={o.phone} onOpen={() => onOpen({ kind: "operator", item: o })} chip={!o.active && <StatusChip tone="cancelled">Хаалттай</StatusChip>} />
      ))
      : customers.filter(match).slice(0, limit).map((c) => (
        <PersonRow key={c.id} mark={c.name[0]} name={c.name} sub={c.phone} onOpen={() => onOpen({ kind: "customer", item: c })} chip={c.authMethod === "reset" && <StatusChip tone="wait">Нууц үггүй</StatusChip>} />
      ));
  const total = seg === "customers" ? customers.filter(match).length : rows.length;

  return (
    <>
      <div className="flex items-center justify-between gap-3 pb-0.5">
        <h1 className={titleCls}>Хүмүүс</h1>
        {seg !== "customers" && <button type="button" onClick={() => onAdd(seg === "couriers" ? "courier" : "operator")} className={softBtn}><Plus className="w-4 h-4" /> {seg === "couriers" ? "Хүргэгч нэмэх" : "Оператор нэмэх"}</button>}
      </div>
      <Segment
        label="Хүмүүс"
        value={seg}
        onChange={(k) => { onSeg(k); setQuery(""); setLimit(PAGE); }}
        items={[{ key: "couriers", label: "Хүргэгч", badge: pending }, { key: "operators", label: "Оператор" }, { key: "customers", label: "Захиалагч" }]}
      />
      {(seg === "customers" || list.length > 6) && <SearchField value={query} onChange={setQuery} placeholder="Нэр, утасны дугаар" />}
      <OrderCard>
        {rows.length ? rows : <OrderNotice>{q ? "Тохирох хүн олдсонгүй." : seg === "couriers" ? "Хүргэгч бүртгэгдээгүй." : seg === "operators" ? "Оператор бүртгэгдээгүй." : "Захиалагч бүртгэгдээгүй."}</OrderNotice>}
      </OrderCard>
      {total > rows.length && <button type="button" onClick={() => setLimit(limit + PAGE)} className={quietBtn}>Цааш харах ({total - rows.length})</button>}
    </>
  );
}

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={`${fieldCls} !pl-10`} />
    </div>
  );
}

interface PersonPanelProps {
  person: Person | null;
  onClose: () => void;
  onVerifyCourier: (id: string, verified: boolean) => void | Promise<void>;
  onSetActive: (kind: "operator" | "courier", id: string, active: boolean) => void | Promise<void>;
  onSaveAccount: (target: AccountTarget, data: Partial<AccountData>) => void | Promise<void>;
  onDelete: (kind: "operator" | "courier", id: string) => void | Promise<void>;
  onResetCustomer: (id: string) => void | Promise<void>;
}

/** Нэг хүний дэлгэрэнгүй, түүн дээр хийх үйлдлүүд */
export function PersonPanel(p: PersonPanelProps) {
  const [last, key] = useLast(p.person);
  if (!last) return null;
  return <Panel key={key} {...p} person={last} open={!!p.person} />;
}

const LOGIN: Record<string, string> = { password: "Нэг удаагийн нууц үгтэй, анх нэвтрээгүй", pass: "Нууц үгтэй", reset: "Дараагийн нэвтрэлтэд шинээр тохируулна" };

function Panel({ person: { kind, item }, open, onClose, onVerifyCourier, onSetActive, onSaveAccount, onDelete, onResetCustomer }: Omit<PersonPanelProps, "person"> & { person: Person; open: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState<"delete" | "reset" | "unverify" | null>(null);
  const [editing, setEditing] = useState<AccountTarget | null>(null);
  const missing = kind === "courier" ? missingDocs(item.vehicle, item) : [];

  async function run(job: () => void | Promise<void>, close = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await job();
      if (close) onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Хадгалж чадсангүй. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={item.name}
      subtitle={kind === "courier" ? `Хүргэгч · ${item.vehicle} · ${item.rating} од · ${item.totalDeliveries} хүргэлт` : kind === "operator" ? "Оператор" : "Захиалагч"}
      footer={kind === "courier" && !item.verified ? (
        <button type="button" disabled={busy || missing.length > 0} onClick={() => void run(() => onVerifyCourier(item.id, true), true)} className={`${mainBtn} hv-next`}>
          {busy ? <Spinner className="w-5 h-5" /> : missing.length ? "Баримт дутуу байна" : <>Баталгаажуулах <FlowIcon name="check" /></>}
        </button>
      ) : undefined}
    >
      {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}

      {kind === "courier" && (
        <OrderCard>
          {!item.verified && (missing.length > 0
            ? <OrderNotice title="Хүргэгчийн ээлж">Дутуу: {missing.join(", ")}.</OrderNotice>
            : <OrderNotice title="Таны ээлж">Зураг бүрийг томруулж үзээд баталгаажуулна уу.</OrderNotice>)}
          {docItems(item.vehicle).map((d) => {
            const value = item[d.key]?.toString().trim();
            const photo = d.key === "photoUrl" || d.key === "licensePhotoUrl" || d.key === "carPhotoUrl";
            return (
              <MenuRow
                key={d.key}
                icon={d.key === "photoUrl" ? Camera : d.key === "carPhotoUrl" ? Car : IdCard}
                label={d.label}
                sub={photo ? (value ? "Дарж томруулна" : d.required ? "Оруулаагүй" : "Заавал биш") : undefined}
                right={photo
                  ? value ? <PhotoZoom src={value} alt={`${item.name}: ${d.label}`} className="w-16 h-12 rounded-[11px]" /> : d.required && <StatusChip tone="cancelled">Дутуу</StatusChip>
                  : <span className={`shrink-0 text-[14px] leading-[18px] font-semibold ${value ? "" : "text-muted-foreground"}`}>{value || (d.required ? "Дутуу" : "—")}</span>}
              />
            );
          })}
        </OrderCard>
      )}

      <OrderCard>
        <MenuRow icon={Phone} label={<span className="tabular">{item.phone}</span>} sub="Залгах" href={`tel:${item.phone}`} />
        {kind !== "customer" && <MenuRow icon={AtSign} label={item.username} sub="Нэвтрэх нэр" />}
        <MenuRow icon={KeyRound} label={LOGIN[item.authMethod] ?? "Хуучин PIN, зурган түгжээтэй"} sub="Нэвтрэлт" />
        <MenuRow icon={CalendarDays} label={<span className="tabular">{item.createdAt}</span>} sub="Бүртгүүлсэн" />
      </OrderCard>

      <OrderCard>
        {kind !== "customer" ? (
          <>
            <MenuRow icon={Power} label="Нэвтрэх эрхтэй" sub={item.active ? "Унтраавал апп-д нэвтрэхгүй" : "Одоо хаалттай"} right={<Switch on={item.active} disabled={busy} onChange={(on) => void run(() => onSetActive(kind, item.id, on))} label="Нэвтрэх эрхтэй" />} />
            <MenuRow icon={Pencil} label="Мэдээлэл засах" onClick={() => setEditing(kind === "operator" ? { kind, item } : { kind, item })} />
            {kind === "courier" && item.verified && <MenuRow icon={BadgeX} label="Баталгаажуулалт цуцлах" sub="Захиалгын санал ирэхээ болино" onClick={() => setAsking("unverify")} />}
            <MenuRow icon={Trash2} label="Устгах" danger chevron={false} onClick={() => setAsking("delete")} />
          </>
        ) : (
          <MenuRow icon={KeyRound} label="Нууц үг цэвэрлэх" sub={item.authMethod === "reset" ? "Цэвэрлэсэн. Дараагийн нэвтрэлтэд шинээр тохируулна." : "Өөрөө «Мартсан уу?» товчоор сэргээж чадахгүй бол"} onClick={item.authMethod === "reset" ? undefined : () => setAsking("reset")} />
        )}
      </OrderCard>

      <ConfirmDialog
        open={asking === "delete"}
        title={`${item.name} устгах уу?`}
        body="Бүртгэл бүрмөсөн устна. Түр хаах бол «Нэвтрэх эрхтэй»-г унтраахад хангалттай."
        confirmLabel="Тийм, устгах"
        cancelLabel="Үгүй"
        onConfirm={() => { if (kind !== "customer") void run(() => onDelete(kind, item.id), true); }}
        onClose={() => setAsking(null)}
      />
      <ConfirmDialog
        open={asking === "unverify"}
        title="Баталгаажуулалт цуцлах уу?"
        body={`${item.name} дахин баталгаажтал захиалга авахгүй.`}
        confirmLabel="Тийм, цуцлах"
        cancelLabel="Үгүй"
        onConfirm={() => void run(() => onVerifyCourier(item.id, false))}
        onClose={() => setAsking(null)}
      />
      <ConfirmDialog
        open={asking === "reset"}
        title="Нууц үг цэвэрлэх үү?"
        body={`${item.name} бүх төхөөрөмжөөс гарна. Дараагийн удаа дугаараа SMS-ээр баталгаажуулаад шинэ нууц үг тохируулна.`}
        confirmLabel="Тийм, цэвэрлэх"
        cancelLabel="Үгүй"
        onConfirm={() => void run(() => onResetCustomer(item.id))}
        onClose={() => setAsking(null)}
      />
      <AccountForm target={editing} onSave={onSaveAccount} onClose={() => setEditing(null)} />
    </Sheet>
  );
}

export type { Person };
