import { useEffect, useState, type ReactNode } from "react";
import { MapPin, Store, Bookmark, History, LocateFixed, Loader2 } from "lucide-react";
import { OrderCard, RowNumber, chipBtn, softBtn } from "../shared/OrderCard";
import { searchLocal, searchMap, type PlaceResult, type PlaceSource } from "../../lib/places";
import type { LatLng } from "../../lib/geo";

interface AddressValue {
  addr: string;
  pos: LatLng | null;
}

interface AddressSearchProps {
  target: "from" | "to";
  value: AddressValue;
  /** picked: жагсаалтаас сонгосон газар (байршил нь энэ нэртэй хамт явна) */
  onChange: (next: Partial<AddressValue>, picked?: boolean) => void;
  /** Апп-ын газрууд, хадгалсан хаяг, өмнөх захиалгууд */
  candidates: PlaceResult[];
  onOpenMap: () => void;
  onMyLocation: () => void;
  locating: boolean;
  geoErr?: string;
  /** Картын доод мөрүүд (дуут мессеж, ачаа) */
  children?: ReactNode;
}

const SOURCE_ICON: Record<PlaceSource, typeof Store> = { partner: Store, saved: Bookmark, recent: History, map: MapPin };
const SOURCE_LABEL: Record<PlaceSource, string> = { partner: "Газрууд", saved: "Хадгалсан", recent: "Өмнө нь", map: "Газрын зургаас" };

/**
 * Хаягийн карт: нэг талбар, доор нь GPS мөр.
 * Бичихэд тохирох газрууд гарна; сонгосны дараа ард нь байр, орц, тоотоо үргэлжлүүлж бичнэ.
 */
export function AddressSearch({ target, value, onChange, candidates, onOpenMap, onMyLocation, locating, geoErr, children }: AddressSearchProps) {
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [resolving, setResolving] = useState<string | null>(null);
  const query = value.addr;
  const isFrom = target === "from";

  // Газрын зургаас хайх — бичиж дуусахыг хүлээнэ (350ms), өмнөх хүсэлтийг цуцална
  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 3 || value.pos) {
      setRemote([]);
      setSearching(false);
      return;
    }
    const ctrl = new AbortController();
    setSearching(true);
    const t = setTimeout(() => {
      searchMap(q, ctrl.signal)
        .then((r) => !ctrl.signal.aborted && setRemote(r))
        .finally(() => !ctrl.signal.aborted && setSearching(false));
    }, 350);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [query, open, value.pos]);

  const local = query.trim()
    ? searchLocal(query, candidates)
    : candidates.filter((c) => c.source !== "partner").slice(0, 5);
  // Апп-ын газрын нэртэй давхардсан газрын зургийн үр дүнг хасна
  const localNames = new Set(local.map((l) => l.name.toLowerCase()));
  // Газрын зургийн эх сурвалж нэг газрыг олон дахин буцаадаг — нэр, дэд гарчгаар давхардлыг хасна
  const seenRemote = new Set<string>();
  const mapResults = remote.filter((r) => {
    const key = `${r.name}|${r.subtitle ?? ""}`.toLowerCase();
    if (localNames.has(r.name.toLowerCase()) || seenRemote.has(key)) return false;
    seenRemote.add(key);
    return true;
  });

  async function pick(r: PlaceResult) {
    let pos = r.pos ?? null;
    if (!pos && r.resolve) {
      setResolving(r.id);
      pos = await r.resolve().catch(() => null);
      setResolving(null);
    }
    // Хадгалсан хаягийн нэр ("Гэр") хүргэгчид юу ч хэлэхгүй тул бүтэн хаягийг нь бичнэ
    onChange({ addr: r.source === "saved" && r.subtitle ? `${r.name}, ${r.subtitle}` : r.name, pos }, true);
    setOpen(false);
    // Гарын товчлуурыг хааж, доорх байршил, дуут тайлбарыг харуулна
    if (pos) (document.activeElement as HTMLElement | null)?.blur();
  }

  const showList = open && !value.pos;

  return (
    <OrderCard>
      <div className="px-3 py-2.5 space-y-1.5">
        <div className="flex items-center gap-2">
          <RowNumber n={1} />
          <label htmlFor={`addr-${target}`} className="flex-1 text-[14px] leading-[18px] font-bold">{isFrom ? "Авах хаяг" : "Хүргэх хаяг"}</label>
          <span className="text-[11px] leading-[14px] font-medium text-muted-foreground">Заавал</span>
        </div>
        <textarea
          id={`addr-${target}`}
          rows={2}
          maxLength={240}
          autoComplete="off"
          required
          value={value.addr}
          onChange={(e) => onChange({ addr: e.target.value })}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={isFrom ? "Баг, байр, орц, тоот" : "Хаана, хэнд хүргэх хаяг"}
          className="hv-field block w-full min-h-[62px] resize-none rounded-[12px] border border-[var(--field-border)] bg-input-background px-[11px] py-2.5 text-[14px] leading-[19px] font-medium placeholder:text-muted-foreground placeholder:font-normal focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      {/* Санал болгох жагсаалт */}
      {showList && (
        <div className="rounded-[12px] border border-border max-h-[40dvh] overflow-y-auto">
          {!query.trim() && isFrom && (
            <button
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => { onMyLocation(); setOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-secondary/60"
            >
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
              </span>
              <span className="text-sm font-semibold">Миний байршил</span>
            </button>
          )}
          {!query.trim() && (
            <button
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => { onOpenMap(); setOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-secondary/60"
            >
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0"><MapPin className="w-4 h-4" /></span>
              <span className="text-sm font-semibold">Газрын зураг дээр заах</span>
            </button>
          )}
          {local.map((r) => (
            <ResultRow key={r.id} r={r} busy={resolving === r.id} onPick={pick} />
          ))}
          {mapResults.length > 0 && (
            <p className="px-4 pt-3 pb-1 text-xs font-semibold text-muted-foreground">{SOURCE_LABEL.map}</p>
          )}
          {mapResults.map((r) => (
            <ResultRow key={r.id} r={r} busy={resolving === r.id} onPick={pick} />
          ))}
          {searching && (
            <p className="flex items-center gap-2 px-4 py-3 text-xs text-muted-foreground">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Газрын зургаас хайж байна...
            </p>
          )}
          {query.trim().length >= 3 && !searching && local.length === 0 && mapResults.length === 0 && (
            <p className="px-4 py-3 text-xs text-muted-foreground">Олдсонгүй. Хаягаа бүтэн бичээд цэгээ газрын зураг дээр заана уу.</p>
          )}
        </div>
      )}

      </div>

      <div className="flex items-center gap-[9px] px-3 py-[7px]">
        <RowNumber n={2} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[13px] leading-[17px] font-semibold">{isFrom ? "GPS байршил" : "Газрын зураг дээрх цэг"}</p>
          <p className="text-[11px] leading-[14px] font-medium text-muted-foreground" role="status">
            {geoErr && !value.pos && !locating ? <span className="text-destructive">{geoErr}</span> : "Заавал"}
          </p>
        </div>
        {value.pos && !locating ? (
          <button type="button" onClick={onOpenMap} aria-label="Хавсаргасан. Байршлыг засах" className={`${chipBtn} text-[11px] leading-[14px] font-semibold`}>Хавсаргасан</button>
        ) : (
          // Илгээгч авах цэг дээрээ байдаг тул шууд GPS; хүргэх цэгийг (эсвэл GPS нээгдээгүй бол) газрын зураг дээр заана
          <button type="button" onClick={!isFrom || geoErr ? onOpenMap : onMyLocation} disabled={locating} className={softBtn}>
            {locating ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : !isFrom || geoErr ? <MapPin className="w-[18px] h-[18px]" strokeWidth={1.75} /> : <LocateFixed className="w-[18px] h-[18px]" strokeWidth={1.75} />}
            {locating ? "Авч байна" : !isFrom || geoErr ? "Цэг заах" : "Байршил авах"}
          </button>
        )}
      </div>

      {children}
    </OrderCard>
  );
}

function ResultRow({ r, busy, onPick }: { r: PlaceResult; busy: boolean; onPick: (r: PlaceResult) => void }) {
  const Icon = SOURCE_ICON[r.source];
  const located = !!r.pos || !!r.resolve;
  return (
    <button
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => onPick(r)}
      className="w-full flex items-center gap-3 px-4 py-2.5 text-left active:bg-secondary/60"
    >
      <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${r.source === "partner" ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}>
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold truncate">{r.name}</span>
        {r.subtitle && <span className="block text-xs text-muted-foreground truncate">{r.subtitle}</span>}
      </span>
      {located ? (
        <MapPin className="w-3.5 h-3.5 text-green-600 shrink-0" aria-label="Байршилтай" />
      ) : (
        <span className="text-xs text-muted-foreground shrink-0">байршилгүй</span>
      )}
    </button>
  );
}
