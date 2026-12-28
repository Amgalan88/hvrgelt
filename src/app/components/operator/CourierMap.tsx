import { lazy, Suspense, useEffect, useState } from "react";
import { Phone } from "lucide-react";
import type { CourierUser, Order } from "../shared/types";
import type { MapMarker } from "../shared/MapView";
import { OrderCard, OrderNotice, RowNumber, softBtn } from "../shared/OrderCard";
import { agoText, watchAllCourierLocations, type CourierLocation } from "../../lib/geo";
import { courierPresence, PRESENCE_LABEL, type Presence, type PresenceStatus } from "../../lib/courierPresence";
import { VEHICLE_ICON } from "../../lib/vehicles";

const MapView = lazy(() => import("../shared/MapView"));

const DOT: Record<PresenceStatus, string> = {
  working: "bg-lime",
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

/** Хүргэгчид хаана, юу хийж байна: газрын зураг, доор нь жагсаалт. Нэрэн дээр дарахад зураг тэр рүү очно */
export function CourierMap({ couriers, orders, presence }: { couriers: CourierUser[]; orders: Order[]; presence: Map<string, Presence> }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = couriers
    .map((c) => ({ c, p: presence.get(c.id)! }))
    .filter((x) => x.p)
    .sort((a, b) => RANK[a.p.status] - RANK[b.p.status]);
  const shown = list.filter((x) => x.p.onMap);
  const selected = list.find((x) => x.c.id === selectedId);

  const markers: MapMarker[] = shown.map(({ c, p }) => ({
    pos: { lat: p.loc!.lat, lng: p.loc!.lng },
    kind: "courier",
    label: `${VEHICLE_ICON[c.vehicle] ?? ""} ${shortName(c.name)}`.trim(),
    // Хуучирсан байршлыг саарлаар — одоо тэнд байгаа эсэх нь баталгаагүй
    tone: !p.fresh || p.status === "resting" || p.status === "unverified" ? "off" : p.status === "busy" ? "busy" : "on",
  }));

  return (
    <div className="space-y-[9px]">
      <OrderCard>
        <Suspense fallback={<div className="h-[46dvh] min-h-64 bg-secondary animate-pulse" />}>
          <MapView
            className="h-[46dvh] min-h-64"
            zoom={13}
            markers={markers}
            fit
            // Хүргэгч хөдлөх бүрт операторын харж буй хэсгийг хөдөлгөхгүй
            fitKey={shown.map((x) => x.c.id).sort().join(",")}
            center={selected?.p.onMap ? { lat: selected.p.loc!.lat, lng: selected.p.loc!.lng } : undefined}
          />
        </Suspense>
        {shown.length === 0 && <OrderNotice title="Байршлаа илгээсэн хүргэгч алга">Хүргэгч «Ажилд гарах» дараад байршлаа зөвшөөрөхөд энд гарна.</OrderNotice>}
      </OrderCard>
      <OrderCard>
        {list.length === 0 && <OrderNotice>Бүртгэлтэй хүргэгч алга.</OrderNotice>}
        {list.map(({ c, p }) => {
          const task = orders.find((o) => o.courierId === c.id && (o.status === "томилогдсон" || o.status === "авсан"));
          const on = selectedId === c.id;
          return (
            <div key={c.id} className={`flex items-center gap-2 px-3 py-2 transition-colors ${on ? "bg-secondary/60" : ""}`}>
              <button type="button" aria-pressed={on} onClick={() => setSelectedId(on ? null : c.id)} className="min-w-0 flex-1 min-h-11 flex items-center gap-2.5 text-left">
                <span className="relative">
                  <RowNumber n={<span className="text-[15px]">{VEHICLE_ICON[c.vehicle] ?? "🛵"}</span>} />
                  <span aria-hidden className={`absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full border-2 border-card box-content ${DOT[p.status]}`} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-[18px] font-semibold truncate">{c.name}</span>
                  <span className="block mt-0.5 text-[12px] leading-[16px] font-normal text-muted-foreground truncate">
                    {PRESENCE_LABEL[p.status]}{p.loc ? ` · ${seenText(p)}` : p.status === "working" || p.status === "busy" ? " · байршил илгээгээгүй" : ""}
                  </span>
                  {task && <span className="block text-[12px] leading-[16px] font-medium text-primary truncate">{task.status === "авсан" ? `Хүргэж байна: ${task.toAddress}` : `Авахаар явж байна: ${task.fromAddress}`}</span>}
                </span>
              </button>
              <a href={`tel:${c.phone}`} aria-label={`${c.name} руу залгах`} className={softBtn}><Phone className="w-4 h-4" /> Залгах</a>
            </div>
          );
        })}
      </OrderCard>
    </div>
  );
}
