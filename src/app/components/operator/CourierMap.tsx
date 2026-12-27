import { lazy, Suspense, useEffect, useState } from "react";
import { ChevronDown, Phone } from "lucide-react";
import type { CourierUser, Order } from "../shared/types";
import type { MapMarker } from "../shared/MapView";
import { agoText, watchAllCourierLocations, type CourierLocation } from "../../lib/geo";
import { courierPresence, PRESENCE_LABEL, type Presence, type PresenceStatus } from "../../lib/courierPresence";
import { VEHICLE_ICON } from "../../lib/vehicles";

const MapView = lazy(() => import("../shared/MapView"));

const OPEN_KEY = "hvrgelt_op_map_open";
const DOT: Record<PresenceStatus, string> = {
  working: "bg-green-500",
  busy: "bg-primary",
  resting: "bg-muted-foreground/40",
  unverified: "bg-muted-foreground/40",
};
const RANK: Record<PresenceStatus, number> = { working: 0, busy: 1, resting: 2, unverified: 3 };

/** "Б. Болд" → "Болд" */
const shortName = (name: string) => name.split(".").pop()?.trim() || name;

/** Хүргэгч бүрийн төлөв, сүүлийн байршил — шууд шинэчлэгдэнэ */
export function useCourierPresence(couriers: CourierUser[], orders: Order[]): Map<string, Presence> {
  const [locs, setLocs] = useState<Map<string, CourierLocation>>(new Map());
  useEffect(() => watchAllCourierLocations(setLocs), []);
  // "3 минутын өмнө" өөрөө урагшилна
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  return new Map(couriers.map((c) => [c.id, courierPresence(c, orders, locs.get(c.id))]));
}

/** Байршлын хугацаа: шинэ бол "дөнгөж сая", илгээгээгүй бол тодорхой хэлнэ */
export function seenText(p: Presence | undefined): string {
  return p?.loc ? agoText(p.loc.updatedAt) : "байршилгүй";
}

export function CourierMap({ couriers, orders, presence }: { couriers: CourierUser[]; orders: Order[]; presence: Map<string, Presence> }) {
  const [open, setOpen] = useState(() => localStorage.getItem(OPEN_KEY) !== "0");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = couriers
    .map((c) => ({ c, p: presence.get(c.id)! }))
    .filter((x) => x.p)
    .sort((a, b) => RANK[a.p.status] - RANK[b.p.status]);
  const shown = list.filter((x) => x.p.onMap);
  const selected = list.find((x) => x.c.id === selectedId);
  const count = (s: PresenceStatus) => list.filter((x) => x.p.status === s).length;
  const task = selected && orders.find((o) => o.courierId === selected.c.id && (o.status === "томилогдсон" || o.status === "авсан"));

  const markers: MapMarker[] = shown.map(({ c, p }) => ({
    pos: { lat: p.loc!.lat, lng: p.loc!.lng },
    kind: "courier",
    label: `${VEHICLE_ICON[c.vehicle] ?? ""} ${shortName(c.name)}`.trim(),
    // Хуучирсан байршлыг саарлаар — одоо тэнд байгаа эсэх нь баталгаагүй
    tone: !p.fresh || p.status === "resting" || p.status === "unverified" ? "off" : p.status === "busy" ? "busy" : "on",
  }));

  function toggle() {
    localStorage.setItem(OPEN_KEY, open ? "0" : "1");
    setOpen(!open);
  }

  return (
    <section aria-label="Хүргэгчид" className="bg-card border border-border rounded-2xl overflow-hidden">
      <button type="button" onClick={toggle} aria-expanded={open} className="w-full min-h-12 flex items-center justify-between gap-3 px-4 py-2.5 text-left">
        <span>
          <span className="block text-sm font-semibold">Хүргэгчид</span>
          <span className="block text-xs text-muted-foreground">Ажилд гарсан {count("working")} · Хүргэлттэй {count("busy")}</span>
        </span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
          {open ? "Зургийг хураах" : "Зураг харах"}
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      {open && (
        <div className="relative">
          <Suspense fallback={<div className="h-64 md:h-80 bg-secondary animate-pulse" />}>
            <MapView
              className="h-64 md:h-80"
              zoom={13}
              markers={markers}
              fit
              // Хүргэгч хөдлөх бүрт операторын харж буй хэсгийг хөдөлгөхгүй
              fitKey={shown.map((x) => x.c.id).sort().join(",")}
              center={selected?.p.onMap ? { lat: selected.p.loc!.lat, lng: selected.p.loc!.lng } : undefined}
            />
          </Suspense>
          {shown.length === 0 && (
            <p className="absolute left-3 right-16 bottom-3 z-10 bg-card/95 border border-border rounded-xl px-3 py-2 text-xs text-center">
              Байршлаа илгээсэн хүргэгч алга. Хүргэгч «Ажилд гарах» асаагаад байршлаа зөвшөөрөхөд энд гарна.
            </p>
          )}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto p-3">
        {list.length === 0 && <p className="text-xs text-muted-foreground px-1">Бүртгэлтэй хүргэгч алга</p>}
        {list.map(({ c, p }) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={selectedId === c.id}
            onClick={() => setSelectedId(selectedId === c.id ? null : c.id)}
            className={`shrink-0 min-h-11 flex items-center gap-2 px-3 py-1.5 rounded-xl border text-left transition-colors ${selectedId === c.id ? "border-primary bg-primary/10" : "border-border bg-secondary/60 hover:border-primary/40"}`}
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${DOT[p.status]}`} />
            <span>
              <span className="block text-sm font-medium leading-tight">{VEHICLE_ICON[c.vehicle]} {shortName(c.name)}</span>
              <span className="block text-xs text-muted-foreground">{p.status === "resting" || p.status === "unverified" ? PRESENCE_LABEL[p.status] : seenText(p)}</span>
            </span>
          </button>
        ))}
      </div>

      {selected && (
        <div className="border-t border-border px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0 text-sm">
            <p className="font-semibold">{selected.c.name} · <span className="font-normal">{PRESENCE_LABEL[selected.p.status]}</span></p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {selected.p.loc ? `Байршил: ${agoText(selected.p.loc.updatedAt)}` : "Байршлаа илгээгээгүй байна"}
              {selected.p.loc && !selected.p.fresh && selected.p.status !== "resting" && " (апп нь хаалттай байж магадгүй)"}
            </p>
            {task && <p className="text-xs text-muted-foreground mt-0.5 truncate">{task.fromAddress} → {task.toAddress}</p>}
          </div>
          <a href={`tel:${selected.c.phone}`} className="shrink-0 min-h-11 inline-flex items-center gap-1.5 px-3 rounded-xl border border-border text-sm font-semibold hover:border-primary/50 hover:text-primary">
            <Phone className="w-4 h-4" /> Залгах
          </a>
        </div>
      )}
    </section>
  );
}
