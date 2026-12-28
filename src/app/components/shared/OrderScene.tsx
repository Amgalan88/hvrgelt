import { Suspense, lazy } from "react";

export type SceneKind = "pickup" | "price" | "payment" | "search" | "dropoff";

const PickupScene = lazy(() => import("./scenes/PickupScene").then((m) => ({ default: m.PickupScene })));
const DropoffScene = lazy(() => import("./scenes/DropoffScene").then((m) => ({ default: m.DropoffScene })));
const ConfirmScene = lazy(() => import("./scenes/ConfirmScene").then((m) => ({ default: m.ConfirmScene })));

/** Алхам бүрийн хөдөлгөөнт зураг. Эх нь Figma загвар (./scenes) */
export function OrderScene({ kind, amount, className = "" }: { kind: SceneKind; amount?: number | null; className?: string }) {
  const height = kind === "dropoff" ? 134 : kind === "price" || kind === "payment" ? 120 : 146;
  return (
    <div className={className}>
      <Suspense fallback={<div className="w-full rounded-[18px] bg-secondary" style={{ aspectRatio: `340 / ${height}` }} />}>
        {kind === "dropoff" ? <DropoffScene /> : kind === "price" || kind === "payment" ? <ConfirmScene amount={amount} /> : <PickupScene />}
      </Suspense>
    </div>
  );
}
