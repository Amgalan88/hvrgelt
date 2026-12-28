import { lazy, Suspense, useState } from "react";
import { ChevronDown, Phone, RotateCcw } from "lucide-react";
import type { BasketItem, CourierDocs, Order, OrderStatus } from "../shared/types";
import type { PaymentIntent } from "../shared/store";
import type { MapMarker } from "../shared/MapView";
import type { Partner } from "./partners";
import { NotifyCard } from "../shared/NotifyCard";
import { OrderCard, OrderNotice, OrderRow, mainBtn, quietBtn, softBtn, titleCls } from "../shared/OrderCard";
import { OrderFacts } from "../shared/OrderFacts";
import { OrderScene, type SceneKind } from "../shared/OrderScene";
import { DeliveryTimer, PayBar } from "../shared/PayBar";
import { StepPills } from "../shared/StepPills";
import type { Tone } from "../shared/orderStatus";
import { VoicePlayer } from "../shared/VoiceNote";
import { CourierProfileModal } from "./CourierProfileModal";
import { DeliveredCelebration } from "./DeliveredCelebration";
import { PaymentPanel } from "./PaymentPanel";
import { useIsDesktop } from "./useIsDesktop";
import { agoText, routeUrl, type CourierLocation, type LatLng } from "../../lib/geo";
import { roadKm } from "../../lib/pricing";
import { useRoute } from "../../lib/route";

const MapView = lazy(() => import("../shared/MapView"));

interface StatusView {
  tone: Tone;
  title: string;
  /** Одоо хэн ажиллаж байгаа */
  who: string;
  body: string;
}

/** Төлөв бүрийг захиалагчийн хэлээр: хэний ээлж, дараа нь юу болох */
function statusView(o: Order): StatusView {
  switch (o.status) {
    case "шинэ":
      return { tone: "wait", title: "Үнийг тогтоож байна", who: "Оператор ажиллаж байна", body: "Та хүлээхэд болно. Үнэ гармагц энд харагдана, ихэвчлэн хэдэн минут болно." };
    case "үнэ батлах":
      return { tone: "action", title: "Үнийг зөвшөөрнө үү", who: "Таны ээлж", body: "Үнээ зөвшөөрсний дараа төлбөрөө хийнэ." };
    case "төлбөр хүлээж байна":
      return { tone: "action", title: "Төлбөрөө хийнэ үү", who: "Таны ээлж", body: "Төлбөр ормогц хүргэгч хайж эхэлнэ." };
    case "жолооч хайж байна":
      return { tone: "wait", title: "Хүргэгч хайж байна", who: "Төлбөр орлоо", body: "Та хүлээхэд болно. Ойр байгаа хүргэгчдэд санал илгээлээ." };
    case "томилогдсон":
      return { tone: "wait", title: "Ачааг авахаар явж байна", who: "Хүргэгч томилогдлоо", body: "Ачаагаа бэлдээд, утсаа авахад бэлэн байгаарай." };
    case "авсан":
      return { tone: "wait", title: "Замдаа явж байна", who: "Ачаа хүргэгчийн гарт", body: "Хүлээн авах хүн утсаа авахад бэлэн байгаарай." };
    case "хүргэгдсэн":
      return { tone: "done", title: "Хүргэгдлээ", who: "Дууссан", body: "" };
    default:
      return { tone: "cancelled", title: "Захиалга цуцлагдсан", who: "Цуцлагдсан", body: "Ижил хаягаар дахин захиалах боломжтой." };
  }
}

const ORDER_PILLS = ["Авах", "Хүргэх", "Батлах"];
/** Төлбөр баталгаажсаны дараах шатууд */
const MILESTONES = ["Төлбөр", "Авах", "Хүргэх"];

const SCENE: Partial<Record<OrderStatus, SceneKind>> = {
  шинэ: "price", "үнэ батлах": "price", "төлбөр хүлээж байна": "payment", "жолооч хайж байна": "search", томилогдсон: "pickup", авсан: "dropoff",
};

/** Маршрут, хүргэгчийн байршил. Компьютер дээр ард нь бүтэн газрын зураг байдаг тул зөвхөн доод мөр */
function TrackMap({ order, courier }: { order: Order; courier: CourierLocation | null }) {
  const desktop = useIsDesktop();
  const from: LatLng | null = order.fromLat != null ? { lat: order.fromLat, lng: order.fromLng! } : null;
  const to: LatLng | null = order.toLat != null ? { lat: order.toLat, lng: order.toLng! } : null;
  const markers: MapMarker[] = [];
  if (from) markers.push({ pos: from, kind: "from" });
  if (to) markers.push({ pos: to, kind: "to" });
  if (courier) markers.push({ pos: courier, kind: "courier" });
  const { route } = useRoute(from, to);
  const km = route?.km ?? (from && to ? roadKm(from, to) : null);
  if (!markers.length) return null;
  return (
    <OrderCard>
      {!desktop && (
        <Suspense fallback={<div className="h-56 bg-secondary animate-pulse" />}>
          <MapView className="h-56" markers={markers} route={route?.path} fit />
        </Suspense>
      )}
      <OrderRow
        label={courier ? <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-primary animate-pulse" />Хүргэгчийн байршил</span> : "Маршрут"}
        action={<a href={routeUrl(from, to, order.fromAddress, order.toAddress)} target="_blank" rel="noreferrer" className={softBtn}>Google Maps</a>}
      >
        {[courier && agoText(courier.updatedAt), km != null && (km < 1 ? `${Math.round(km * 1000)} м зам` : `${km.toFixed(1)} км зам`)].filter(Boolean).join(" · ")}
      </OrderRow>
    </OrderCard>
  );
}

interface OrderTrackingProps {
  order: Order;
  partners: Partner[];
  bankInfo: string;
  courierLoc: CourierLocation | null;
  courierDocs: (courierId?: string) => CourierDocs | undefined;
  courierRating: (courierId?: string) => number | undefined;
  testPayments: boolean;
  viewAs: boolean;
  userId: string;
  userPhone: string;
  onConfirmOrder: (orderId: string) => void;
  onCreatePayment: (orderId: string, amount: number, opts?: { test?: boolean }) => Promise<PaymentIntent>;
  onCheckPayment: (paymentId: string, opts?: { test?: boolean }) => Promise<boolean>;
  onMarkPaid: (orderId: string, method: string) => Promise<void>;
  onRate: (orderId: string, score: number, comment?: string) => Promise<void>;
  onFeedback: (data: { phone: string; message: string; orderId?: string }) => Promise<void>;
  onCancel: (orderId: string) => void;
  onRepeat: (order: Order) => void;
  onNew: () => void;
  onDone: () => void;
}

/** Явж буй захиалга: эхлээд одоо юу болж байна, дараа нь юу хийх, эцэст нь дэлгэрэнгүй */
export function OrderTracking(p: OrderTrackingProps) {
  const { order } = p;
  const [profileOpen, setProfileOpen] = useState(false);
  const view = statusView(order);
  // Төлбөр төлөхөөс өмнө захиалагч өөрөө цуцална (дараа нь оператор)
  const canCancel = order.status === "шинэ" || order.status === "үнэ батлах" || order.status === "төлбөр хүлээж байна";
  const onTheWay = order.status === "томилогдсон" || order.status === "авсан";
  const paid = onTheWay || order.status === "жолооч хайж байна";
  const scene = SCENE[order.status];
  const shop = p.partners.find((x) => x.id === order.partnerId);
  const basket: BasketItem[] = order.basket ?? [];

  return (
    <div className="space-y-[9px]">
      {view.tone === "done" ? (
        <DeliveredCelebration order={order} userPhone={p.userPhone} onRate={p.onRate} onFeedback={p.onFeedback} onDone={p.onDone} onRepeat={() => p.onRepeat(order)} />
      ) : (
        <>
          {/* Төлөх хүртэл "3. Батлах" алхамд, төлсний дараа хүргэлтийн шат */}
          {view.tone !== "cancelled" && (paid
            ? <StepPills steps={MILESTONES} current={order.status === "авсан" ? 2 : 1} label="Хүргэлтийн шат" />
            : <StepPills steps={ORDER_PILLS} current={2} label="Захиалгын алхам" />)}
          {scene && <OrderScene kind={scene} amount={order.price} />}
          <h1 className={`${titleCls} pb-0.5`} aria-live="polite">{view.title}</h1>
          <OrderCard>
            {onTheWay && order.courierName && (
              <OrderRow
                label="Таны хүргэгч"
                sub={order.eta && `Ойролцоогоор ${order.eta}-д`}
                action={<button type="button" onClick={() => setProfileOpen(true)} className={softBtn}>Танилцах</button>}
              >
                {order.courierName}
              </OrderRow>
            )}
            <OrderRow n={1} label="Авах хаяг" state={order.status === "авсан" ? "done" : undefined}>{order.fromDetail || order.fromAddress}</OrderRow>
            <OrderRow n={2} label="Хүргэх хаяг">{order.toDetail || order.toAddress}</OrderRow>
            <OrderNotice title={view.who}>{view.body}</OrderNotice>
          </OrderCard>

          {view.tone === "cancelled" ? (
            <>
              <button type="button" onClick={() => p.onRepeat(order)} className={`${mainBtn} hv-next`}><RotateCcw className="w-[18px] h-[18px]" /> Дахин захиалах</button>
              <button type="button" onClick={p.onNew} className={quietBtn}>Өөр хаягаар захиалах</button>
            </>
          ) : order.status === "төлбөр хүлээж байна" ? (
            <PaymentPanel
              order={order}
              bankInfo={p.bankInfo}
              createPayment={p.onCreatePayment}
              checkPayment={p.onCheckPayment}
              test={p.testPayments}
              onPaid={(method) => p.onMarkPaid(order.id, method)}
            />
          ) : (
            <PayBar
              label={paid ? "Төлбөр баталгаажсан ✓" : "Нийт төлбөр"}
              amount={order.price}
              aside={{ label: "Хүргэлтийн цаг", value: <DeliveryTimer since={paid ? order.searchingSince : undefined} /> }}
            >
              {order.status === "үнэ батлах" && (
                <button type="button" onClick={() => p.onConfirmOrder(order.id)} className={`${mainBtn} hv-next`}>Зөвшөөрөөд төлөх</button>
              )}
              {onTheWay && order.courierPhone && (
                <a href={`tel:${order.courierPhone}`} className={mainBtn}><Phone className="w-[18px] h-[18px]" /> Хүргэгч рүү залгах</a>
              )}
            </PayBar>
          )}

          {!p.viewAs && view.tone !== "cancelled" && <NotifyCard role="customer" userId={p.userId} hint={view.tone === "wait" && !onTheWay} />}

          {/* Барааны төлбөрийн QR: тухайн газарт төлнө */}
          {basket.length > 0 && onTheWay && (
            <OrderCard>
              <OrderRow label={`Барааны төлбөр · ${shop?.name ?? "Тухайн газар"}`} sub="Хүргэлтийн төлбөр төлөгдсөн. Барааны төлбөрийг газарт нь төлнө.">
                {(order.basketTotal ?? 0).toLocaleString()} ₮
              </OrderRow>
              {shop?.paymentQrUrl
                ? <div className="p-3"><img src={shop.paymentQrUrl} alt="Барааны төлбөрийн QR" className="w-44 h-44 mx-auto rounded-[12px] bg-white p-2 border border-border" /></div>
                : <OrderNotice>Энэ газар QR-гүй тул бэлнээр төлнө.</OrderNotice>}
            </OrderCard>
          )}

          {view.tone !== "cancelled" && <TrackMap order={order} courier={p.courierLoc} />}
        </>
      )}

      {/* Дэлгэрэнгүй: хэрэгтэй үед л нээнэ */}
      <details className="group bg-card border border-border rounded-[18px] overflow-hidden">
        <summary className="flex items-center justify-between min-h-12 px-3 cursor-pointer list-none text-[14px] leading-[18px] font-semibold [&::-webkit-details-marker]:hidden">
          Захиалгын дэлгэрэнгүй
          <ChevronDown aria-hidden className="w-4 h-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-border divide-y divide-border">
          <OrderFacts order={order} />
          {(order.fromVoiceUrl || order.toVoiceUrl) && (
            <div className="px-3 pb-3">
              <VoicePlayer url={order.fromVoiceUrl} label="Авах хаягийн дуут мессеж" />
              <VoicePlayer url={order.toVoiceUrl} label="Хүргэх хаягийн дуут мессеж" />
            </div>
          )}
          <p className="px-3 py-2.5 text-[12px] leading-[16px] text-muted-foreground break-all">Захиалсан {order.createdAt} · Дугаар {order.id}</p>
        </div>
      </details>

      {canCancel && <button type="button" onClick={() => p.onCancel(order.id)} className={`${quietBtn} hover:text-destructive`}>Захиалга цуцлах</button>}

      {order.courierName && (
        <CourierProfileModal
          open={profileOpen}
          name={order.courierName}
          phone={order.courierPhone ?? ""}
          docs={p.courierDocs(order.courierId)}
          rating={p.courierRating(order.courierId)}
          onClose={() => setProfileOpen(false)}
        />
      )}
    </div>
  );
}
