import { useEffect, useState, type ReactNode } from "react";
import { MapPin, Store, Bookmark, History, LocateFixed, Loader2 } from "lucide-react";
import { OrderCard, softBtn } from "../shared/OrderCard";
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
  /** Байршилтай бол үнэ шууд гарна гэдгийг сануулах эсэх */
  autoPriceHint?: boolean;
  /** Картын доод мөрүүд (дуут мессеж, ачаа) */
  children?: ReactNode;
}

const SOURCE_ICON: Record<PlaceSource, typeof Store> = { partner: Store, saved: Bookmark, recent: History, map: MapPin };
const SOURCE_LABEL: Record<PlaceSource, string> = { partner: "Газрууд", saved: "Хадгалсан", recent: "Өмнө нь", map: "Газрын зургаас" };

/**
 * Хаягийн карт: нэг талбар, доор нь GPS мөр.
 * Бичихэд тохирох газрууд гарна; сонгосны дараа ард нь байр, орц, тоотоо үргэлжлүүлж бичнэ.
 */
export function AddressSearch({ target, value, onChange, candidates, onOpenMap, onMyLocation, locating, geoErr, autoPriceHint, children }: AddressSearchProps) {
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
      <div className="pb-2.5">
        <label htmlFor={`addr-${target}`} className="block text-base font-bold">{isFrom ? "Авах хаяг" : "Хүргэх хаяг"}</label>
        <textarea
          id={`addr-${target}`}
          rows={2}
          maxLength={240}
          autoComplete="off"
          value={value.addr}
          onChange={(e) => onChange({ addr: e.target.value })}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={isFrom ? "Байр, орц, тоот эсвэл газрын нэр" : "Хаана, хэнд хүргэх хаяг"}
          className="mt-1.5 block w-full min-h-[74px] resize-y rounded-[9px] border border-border bg-background p-[9px] text-base leading-[1.45] placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      {/* Санал болгох жагсаалт */}
      {showList && (
        <div className="mt-1.5 rounded-[9px] border border-border max-h-[40dvh] overflow-y-auto">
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

      <div className="py-2.5">
        <div className="flex items-center justify-between gap-2.5">
          <p className="text-base font-bold">GPS байршил</p>
          {/* Илгээгч авах цэг дээрээ байдаг тул шууд GPS; хүргэх цэгийг газрын зураг дээр заана */}
          <button type="button" onClick={value.pos || !isFrom ? onOpenMap : onMyLocation} disabled={locating} className={softBtn}>
            {locating ? <><Loader2 className="w-4 h-4 animate-spin" /> Авч байна</> : value.pos ? "Хавсаргасан ✓" : isFrom ? "Байршил авах" : "Цэг заах"}
          </button>
        </div>
        {!value.pos && !locating && (
          <p className="text-[13px] text-muted-foreground" role="status">
            {geoErr && <span className="block text-destructive">{geoErr}</span>}
            {isFrom
              ? <button type="button" onClick={onOpenMap} className="min-h-8 text-left underline underline-offset-2">Эсвэл газрын зураг дээр заах</button>
              : autoPriceHint ? "Цэгээ заавал үнэ шууд гарна." : null}
          </p>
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
