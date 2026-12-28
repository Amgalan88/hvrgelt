import { lazy, Suspense, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { LocateFixed, Loader2, Search } from "lucide-react";
import { FlowIcon } from "../shared/FlowIcon";
import { fieldCls } from "../shared/Field";
import { mainBtn } from "../shared/OrderCard";
import { roundBtn, useDialog } from "../shared/Sheet";
import { searchMap, type PlaceResult } from "../../lib/places";
import { DARKHAN_CENTER, currentPosition, geoErrorText, type GeoError, type LatLng } from "../../lib/geo";

const MapView = lazy(() => import("../shared/MapView"));

interface LocationPickerProps {
  target: "from" | "to";
  initial?: LatLng | null;
  onPick: (pos: LatLng) => void;
  onClose: () => void;
  /** Гарчгийг өөрчлөх (жишээ нь супер админ газрын байршил заахад) */
  title?: string;
  /** Хайлтын талбарт урьдчилан бичих */
  initialQuery?: string;
  error?: string;
}

/**
 * Газрын зураг дээр цэг заах. Төвийн тэмдэг тогтмол, хэрэглэгч газрын
 * зургийг чирж байрлуулна — жижиг дэлгэцэн дээр хуруугаар тэмдэг чирэхээс
 * хамаагүй нарийвчлалтай.
 */
export function LocationPicker({ target, initial, onPick, onClose, title: titleOverride, initialQuery = "", error: externalError }: LocationPickerProps) {
  const [center, setCenter] = useState<LatLng>(initial ?? DARKHAN_CENTER);
  const [jumpTo, setJumpTo] = useState<LatLng | undefined>(initial ?? undefined);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  async function useMyLocation() {
    setLocating(true);
    setError("");
    try {
      const p = await currentPosition();
      setJumpTo(p);
      setCenter(p);
    } catch (e) {
      setError(geoErrorText(e as GeoError));
    } finally {
      setLocating(false);
    }
  }

  const title = titleOverride ?? (target === "from" ? "Авах цэгээ заана уу" : "Хүргэх цэгээ заана уу");

  // Газрын зургаас хайх — олдсон газар руу газрын зургийг шилжүүлнэ
  const [q, setQ] = useState(initialQuery);
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);
  async function runSearch() {
    if (q.trim().length < 3) return;
    setSearching(true);
    setNotFound(false);
    const ctrl = new AbortController();
    const r = await searchMap(q, ctrl.signal);
    setResults(r);
    setNotFound(!r.length);
    setSearching(false);
  }
  async function jump(r: PlaceResult) {
    const pos = r.pos ?? (r.resolve ? await r.resolve() : null);
    setResults([]);
    if (pos) { setJumpTo(pos); setCenter(pos); }
  }

  const ref = useDialog(true, onClose);

  return createPortal(
    <motion.div
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] bg-background flex flex-col focus:outline-none"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.2 }}
    >
      <header className="pt-[env(safe-area-inset-top)]">
        <div className="max-w-[440px] md:max-w-2xl mx-auto px-6 pt-2 pb-2.5 space-y-2.5">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onClose} aria-label="Буцах" className={roundBtn}><FlowIcon name="back" /></button>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[15px] leading-[19px] font-bold">{title}</p>
              <p className="text-[12px] leading-[16px] text-muted-foreground">Зургаа чирж, тэмдгийг яг байрлал дээр нь тавина</p>
            </div>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void runSearch(); }} className="relative">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Газар, байгууллага хайх"
              aria-label="Газар хайх"
              enterKeyHint="search"
              className={`${fieldCls} pr-[74px]`}
            />
            <button type="submit" aria-label="Хайх" className="absolute right-1 top-1 h-10 min-w-[62px] rounded-[9px] bg-secondary text-primary flex items-center justify-center">
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </button>
            {(results.length > 0 || notFound) && (
              <div className="absolute inset-x-0 top-full mt-1.5 z-[700] bg-card border border-border rounded-[14px] shadow-lg overflow-hidden divide-y divide-border max-h-[45dvh] overflow-y-auto">
                {notFound && <p className="px-3 py-3 text-[13px] leading-[18px] text-muted-foreground">Олдсонгүй. Зургаа чирж цэгээ заана уу.</p>}
                {results.map((r) => (
                  <button key={r.id} type="button" onClick={() => void jump(r)} className="w-full min-h-12 text-left px-3 py-2 hover:bg-secondary/60 active:bg-secondary">
                    <span className="block text-[14px] leading-[18px] font-semibold truncate">{r.name}</span>
                    {r.subtitle && <span className="block text-[12px] leading-[16px] font-normal text-muted-foreground truncate">{r.subtitle}</span>}
                  </button>
                ))}
              </div>
            )}
          </form>
        </div>
      </header>

      <div className="relative flex-1">
        <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center"><Loader2 className="w-6 h-6 text-primary animate-spin" /></div>}>
          <MapView className="absolute inset-0" center={jumpTo} pick={target} onCenterChange={setCenter} zoom={initial ? 17 : 14} />
        </Suspense>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="absolute top-3 right-3 z-[600] min-h-11 flex items-center gap-1.5 bg-card text-primary shadow-md rounded-[14px] px-3.5 text-[13px] font-bold disabled:opacity-60"
        >
          {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
          Миний байршил
        </button>
      </div>

      <div className="bg-card border-t border-border">
        <div className="max-w-[440px] mx-auto px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-2">
          {(error || externalError) && <p role="alert" className="text-[12px] leading-[16px] font-medium text-destructive">{error || externalError}</p>}
          <button type="button" onClick={() => onPick(center)} className={`${mainBtn} hv-next`}>Энэ цэгийг сонгох <FlowIcon name="check" /></button>
        </div>
      </div>
    </motion.div>,
    document.body,
  );
}
