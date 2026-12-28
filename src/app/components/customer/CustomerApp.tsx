import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleHelp, ClipboardList, Phone, Plus, Smartphone, Store, User as UserIcon } from "lucide-react";
import type { Order, CourierDocs, BasketItem, PartnerProduct } from "../shared/types";
import type { PaymentIntent, NewOrder } from "../shared/store";
import type { MapMarker } from "../shared/MapView";
import type { CargoInfo } from "./CargoDetails";
import type { Partner } from "./partners";
import { BottomBar, TabBar, type TabItem } from "../shared/Bars";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { FlowIcon } from "../shared/FlowIcon";
import { HelpModal, useFirstVisitHelp } from "../shared/HelpGuide";
import { InstallButton } from "../shared/InstallApp";
import { Logo } from "../shared/Logo";
import { MenuRow } from "../shared/Menu";
import { OrderCard, OrderNotice, OrderRow, chipBtn, mainBtn, softBtn, titleCls } from "../shared/OrderCard";
import { OrderScene, type SceneKind } from "../shared/OrderScene";
import { DeliveryTimer, PayBar } from "../shared/PayBar";
import { Sheet, roundBtn } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import { StepPills } from "../shared/StepPills";
import { useUndo } from "../shared/Undo";
import { useUser, type QuickOrder } from "../shared/UserContext";
import { VoiceRecorder } from "../shared/VoiceNote";
import { AddressSearch } from "./AddressSearch";
import { CargoSheet } from "./CargoSheet";
import { LocationPicker } from "./LocationPicker";
import { OrderHistory } from "./OrderHistory";
import { OrderTracking } from "./OrderTracking";
import { PartnerShop } from "./PartnerShop";
import { PlacesTab } from "./PlacesTab";
import { QuickOrders } from "./QuickOrders";
import { SERVICE_SHORT } from "./ServicePick";
import { SettingsPage } from "./SettingsPage";
import { ACTIVE_SERVICES, isActiveService, serviceById, subServiceById } from "./services";
import { useIsDesktop } from "./useIsDesktop";
import { CLOSED_TEXT, PHONES, WORK_HOURS } from "../../lib/contact";
import { isLatLng, watchCourierLocation, currentPosition, geoErrorText, type GeoError, type LatLng, type CourierLocation } from "../../lib/geo";
import type { PlaceResult } from "../../lib/places";
import { quoteDelivery, AUTO_PRICE_SERVICES, type Tariff } from "../../lib/pricing";
import { useRoute } from "../../lib/route";

const MapView = lazy(() => import("../shared/MapView"));

const PANEL_PX = 480 + 24; // компьютер дээрх самбарын өргөн (30rem) + захын зай

const HELP_STEPS = [
  "Авах хаягаа бичээд «Байршил авах» дарна.",
  "Хүргэх хаягаа бичээд газрын зураг дээр цэгийг нь заана.",
  "Ачааны жингээ сонгоход үнэ шууд гарна. 20 кг-аас дээш ачаа, хүүхэд хүргэлтийн үнийг оператор тогтооно.",
  "Апп дотроо төлбөрөө төлнө. Төлбөр ормогц хүргэгч хайж, цаг тоолж эхэлнэ.",
  "Хүргэгч хаана яваа нь газрын зураг дээр харагдана.",
];

type AppTab = "order" | "places" | "history" | "settings";
type NavKey = "history" | "places" | "help" | "settings";

/** Захиалах 3 алхам: авах хаяг → хүргэх хаяг → шалгаж батлах */
type FormStep = 0 | 1 | 2;
const ORDER_STEPS: { pill: string; now: string; title: string; scene: SceneKind }[] = [
  { pill: "Авах", now: "Авах хаяг", title: "Авах хаягаа оруулна уу", scene: "pickup" },
  { pill: "Хүргэх", now: "Хүргэх хаяг", title: "Хүргэх хаягаа оруулна уу", scene: "dropoff" },
  { pill: "Батлах", now: "Батлах", title: "Захиалгаа шалгаарай", scene: "payment" },
];
const ORDER_PILLS = ORDER_STEPS.map((x) => x.pill);
const NO_CARGO: CargoInfo = { fragile: false, urgent: false };

/** Газрын ангилалыг үйлчилгээний дэд төрөл рүү буулгана */
const SUB_BY_CATEGORY: Record<string, string> = { "Карго": "cargo", "Тээш": "luggage", "Зах": "grocery", "Дэлгүүр": "shop", "Кофе шоп": "grocery", "Аптек": "shop" };

const isLive = (o: Order) => !["хүргэгдсэн", "цуцлагдсан"].includes(o.status);

/** Хуучин ноорог, өмнөх захиалга дахь тусдаа "байр, тоот"-ыг нэг хаяг болгоно */
function fullAddress(addr?: string, detail?: string): string {
  return detail && detail !== addr ? [addr, detail].filter(Boolean).join(", ") : addr ?? "";
}

// ── Захиалгын ноорог ─────────────────────────────────────────────────
// Хуудас дахин ачаалах, апп хаагдахад бичсэн маягт алдагдахгүй.
// Төхөөрөмж дээр л хадгалагдана; захиалга илгээгдмэгц устна.
interface OrderDraft {
  fromAddr: string; toAddr: string;
  /** Хуучин ноорогт л байна */
  fromDetail?: string; toDetail?: string;
  note: string; serviceId: string; subServiceId: string | null;
  fromPos: LatLng | null; toPos: LatLng | null;
  weightKg?: number;
}
const draftKey = (userId: string) => `hvrgelt_order_draft_${userId}`;

function readDraft(userId: string): Partial<OrderDraft> {
  try {
    const raw = localStorage.getItem(draftKey(userId));
    return raw ? (JSON.parse(raw) as Partial<OrderDraft>) : {};
  } catch {
    return {};
  }
}

function writeDraft(userId: string, d: OrderDraft) {
  try {
    const empty = !d.fromAddr && !d.toAddr && !d.note && !d.fromPos && !d.toPos;
    if (empty) localStorage.removeItem(draftKey(userId));
    else localStorage.setItem(draftKey(userId), JSON.stringify(d));
  } catch {
    /* хадгалах боломжгүй: энэ удаад л санана */
  }
}

interface CustomerAppProps {
  /** Захиалга авч байгаа эсэх (супер админ унтраасан бол захиалга илгээхгүй) */
  ordersOpen?: boolean;
  /** Захиалга нээлттэй эсэхийг серверээс дахин уншина */
  onCheckOrdersOpen?: () => Promise<boolean>;
  orders: Order[];
  partners: Partner[];
  products: PartnerProduct[];
  bankInfo: string;
  courierDocs: (courierId?: string) => CourierDocs | undefined;
  /** Хүргэгчийн үнэлгээний дундаж (DB) */
  courierRating: (courierId?: string) => number | undefined;
  onAddOrder: (order: NewOrder) => Promise<string>;
  /** Байршлаар шууд үнэ бодох тариф */
  tariff: Tariff;
  onCancelOrder: (orderId: string) => void;
  onConfirmOrder: (orderId: string) => void;
  onCreatePayment: (orderId: string, amount: number, opts?: { test?: boolean }) => Promise<PaymentIntent>;
  onCheckPayment: (paymentId: string, opts?: { test?: boolean }) => Promise<boolean>;
  onMarkPaid: (orderId: string, method: string) => Promise<void>;
  /** Туршилтын QPay харуулах эсэх (супер админ role-оор үзэж байх үед) */
  testPayments?: boolean;
  /** Супер админ role-оор үзэж байна: мэдэгдлийг өөрийн утсанд бүртгэхгүй */
  viewAs?: boolean;
  onRate: (orderId: string, score: number, comment?: string) => Promise<void>;
  onFeedback: (data: { phone: string; message: string; orderId?: string }) => Promise<void>;
  myOrderId: string | null;
  setMyOrderId: (id: string | null) => void;
  userName: string;
  userId: string;
  userPhone: string;
  onLogout: () => void;
  /** null = багана хараахан байхгүй, false = баталгаажаагүй */
  phoneVerified?: boolean | null;
  onPhoneChanged?: (phone: string) => void;
  /** Явж буй захиалгыг харна, шинэ захиалга хаалттай */
  phoneUnverified?: boolean;
  onRequestVerify?: () => void;
}

/** Буцах товч, хаана байгааг хэлэх нэр */
function FlowBack({ onClick, label, className = "" }: { onClick: () => void; label: string; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={`items-center gap-3 text-[15px] leading-[19px] font-semibold ${className}`}>
      <span className={roundBtn}><FlowIcon name="back" /><span className="sr-only">Буцах</span></span>
      {label}
    </button>
  );
}

export function CustomerApp({ ordersOpen = true, onCheckOrdersOpen, orders, partners, products, bankInfo, courierDocs, courierRating, onAddOrder, tariff, onCancelOrder, onConfirmOrder, onCreatePayment, onCheckPayment, onMarkPaid, testPayments = false, viewAs = false, onRate, onFeedback, myOrderId, setMyOrderId, userName, userId, userPhone, onLogout, phoneVerified = null, onPhoneChanged, phoneUnverified = false, onRequestVerify }: CustomerAppProps) {
  const { savedAddresses, quickOrders, saveQuickOrders } = useUser();
  const { offerUndo } = useUndo();
  const [helpOpen, setHelpOpen] = useFirstVisitHelp("customer");
  const [draft] = useState(() => readDraft(userId));

  // Апп нээхэд: бөглөж байсан ноорог, эсвэл явж буй захиалга, аль нь ч байхгүй бол шинэ захиалга
  const [start] = useState(() => {
    if (myOrderId) return { id: myOrderId, list: false };
    if (draft.fromAddr || draft.toAddr) return { id: null, list: false };
    const live = orders.filter((o) => o.customerId === userId && isLive(o));
    return { id: live.length === 1 ? live[0].id : null, list: live.length > 1 };
  });
  const [tab, setAppTab] = useState<AppTab>(start.list ? "history" : "order");
  const [orderStep, setOrderStep] = useState<"form" | "tracking">(start.id ? "tracking" : "form");
  useEffect(() => {
    if (start.id && start.id !== myOrderId) setMyOrderId(start.id);
    // Зөвхөн нээх үед
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (phoneUnverified && myOrderId) setOrderStep("tracking");
  }, [phoneUnverified, myOrderId]);

  function blockIfUnverified() {
    if (!phoneUnverified) return false;
    onRequestVerify?.();
    return true;
  }

  // ── Маягт ────────────────────────────────────────────────────────────
  const [fromAddr, setFromAddr] = useState(() => fullAddress(draft.fromAddr, draft.fromDetail));
  const [toAddr, setToAddr] = useState(() => fullAddress(draft.toAddr, draft.toDetail));
  const [note, setNote] = useState(draft.note ?? "");
  const [serviceId, setServiceId] = useState<string>(draft.serviceId && isActiveService(draft.serviceId) ? draft.serviceId : ACTIVE_SERVICES[0].id);
  const [subServiceId, setSubServiceId] = useState<string | null>(isActiveService(draft.serviceId) ? draft.subServiceId ?? null : null);
  const [cargo, setCargo] = useState<CargoInfo>(() => ({ ...NO_CARGO, weightKg: draft.weightKg }));
  const [basket, setBasket] = useState<BasketItem[]>([]);
  const [basketPartnerId, setBasketPartnerId] = useState<string | null>(null);
  const [shopPartner, setShopPartner] = useState<Partner | null>(null);
  const [fromVoice, setFromVoice] = useState<string | null>(null);
  const [toVoice, setToVoice] = useState<string | null>(null);
  const [cargoOpen, setCargoOpen] = useState(false);
  /** Байнгын хүргэлтээс эхэлсэн бол захиалсны дараа цэг, ачааг нь түүнд хадгална */
  const [quickId, setQuickId] = useState<string | null>(null);
  // Жагсаалтаас сонгосон газрын нэр: хаягийг өөр болгож засвал хуучин байршил нь арилна
  const picked = useRef<{ from: string | null; to: string | null }>({ from: null, to: null });
  // Газрын зураг дээр заасан цэгүүд
  const [fromPos, setFromPos] = useState<LatLng | null>(draft.fromPos ?? null);
  const [toPos, setToPos] = useState<LatLng | null>(draft.toPos ?? null);

  // Маягт өөрчлөгдөх бүрт ноорог хадгална
  useEffect(() => {
    writeDraft(userId, { fromAddr, toAddr, note, serviceId, subServiceId, fromPos, toPos, weightKg: cargo.weightKg });
  }, [userId, fromAddr, toAddr, note, serviceId, subServiceId, fromPos, toPos, cargo.weightKg]);
  const [pickerFor, setPickerFor] = useState<"from" | "to" | null>(null);
  // Ноорогтой бол хаана хүрснээс нь үргэлжлүүлнэ
  const [formStep, setFormStep] = useState<FormStep>(() => (draft.fromAddr && draft.toAddr ? 2 : draft.fromAddr ? 1 : 0));
  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [locating, setLocating] = useState(false);
  const [geoErr, setGeoErr] = useState("");
  const [placing, setPlacing] = useState(false);
  // Цуцлахын өмнө асууна: нэг товшилтоор санамсаргүй цуцлагдахаас сэргийлнэ
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);

  /** Алхам солигдоход дээрээс нь эхэлж, гарчигт фокус өгнө (дэлгэц уншигч шинэ алхмыг хэлнэ) */
  function toTop() {
    window.scrollTo({ top: 0 });
    panelRef.current?.scrollTo({ top: 0 });
  }
  function goStep(n: FormStep) {
    setGeoErr("");
    setOrderError(null);
    setFormStep(n);
    toTop();
    setTimeout(() => headingRef.current?.focus({ preventScroll: true }), 60);
  }
  function openTab(next: AppTab) {
    setAppTab(next);
    toTop();
  }

  async function locateMe(target: "from" | "to") {
    setLocating(true);
    setGeoErr("");
    try {
      const p = await currentPosition();
      picked.current[target] = null;
      if (target === "from") {
        setFromPos(p);
        if (!fromAddr.trim()) setFromAddr("Миний байршил");
      } else {
        setToPos(p);
        if (!toAddr.trim()) setToAddr("Миний байршил");
      }
    } catch (e) {
      setGeoErr(geoErrorText(e as GeoError));
    } finally {
      setLocating(false);
    }
  }

  const basketTotal = basket.reduce((s, i) => s + i.price * i.qty, 0);
  const basketPartner = partners.find((x) => x.id === basketPartnerId);
  const service = serviceById(serviceId);
  const subService = subServiceById(serviceId, subServiceId ?? undefined);

  /**
   * Үйлчилгээ солиход өмнөх үйлчилгээнд бичсэн тэмдэглэл, дэд төрөл,
   * ачааны мэдээлэл цэвэрлэгдэнэ (шинэ үйлчилгээнд хамааралгүй тул).
   * Бичсэн зүйлтэй байсан бол "Буцаах"-аар бүгд сэргэнэ.
   */
  function pickService(id: string) {
    if (id === serviceId) return;
    const prev = { serviceId, subServiceId, note, cargo };
    const hadInput = !!(subServiceId || note.trim() || cargo.photoUrl || cargo.fragile || cargo.urgent || cargo.handToHand);
    setServiceId(id);
    setSubServiceId(null);
    setNote("");
    setCargo(NO_CARGO);
    if (!hadInput) return;
    offerUndo("Өмнө бичсэн ачааны мэдээлэл арилсан", () => {
      setServiceId(prev.serviceId);
      setSubServiceId(prev.subServiceId);
      setNote(prev.note);
      setCargo(prev.cargo);
    });
  }

  /** Сагс цэвэрлэх. Буцааж болно */
  function clearBasket() {
    const prev = { basket, basketPartnerId };
    setBasket([]);
    setBasketPartnerId(null);
    offerUndo("Сагс хоосорлоо", () => {
      setBasket(prev.basket);
      setBasketPartnerId(prev.basketPartnerId);
    });
  }

  // Хаяг хайлтын эх үүсвэр: апп-ын газрууд (байршилтай нь эхэнд), хадгалсан
  // хаягууд, өөрийн өмнөх захиалгын цэгүүд. Бусдын хаягийг хэзээ ч санал болгохгүй.
  const placeCandidates = useMemo<PlaceResult[]>(() => {
    const list: PlaceResult[] = [];
    for (const p of partners) {
      list.push({
        id: `p-${p.id}`,
        name: p.name,
        subtitle: [p.category, p.address].filter(Boolean).join(" · "),
        source: "partner",
        pos: p.lat != null && p.lng != null ? { lat: p.lat, lng: p.lng } : undefined,
      });
    }
    for (const a of savedAddresses) {
      list.push({ id: `s-${a.id}`, name: a.label, subtitle: [a.address, a.detail].filter(Boolean).join(", "), source: "saved", pos: a.pos });
    }
    const seen = new Set(list.map((x) => x.name.toLowerCase()));
    for (const o of orders) {
      if (o.customerId !== userId) continue;
      const pts = [
        { name: o.fromAddress, lat: o.fromLat, lng: o.fromLng },
        { name: o.toAddress, lat: o.toLat, lng: o.toLng },
      ];
      for (const pt of pts) {
        const key = pt.name?.toLowerCase();
        if (!key || seen.has(key) || pt.name === "Газрын зураг дээр заасан цэг" || pt.name === "Миний байршил") continue;
        seen.add(key);
        list.push({ id: `r-${o.id}-${key}`, name: pt.name, source: "recent", pos: pt.lat != null && pt.lng != null ? { lat: pt.lat, lng: pt.lng! } : undefined });
      }
    }
    return list;
  }, [partners, savedAddresses, orders, userId]);

  // Байршлаар шууд үнэ: тариф асаалттай, үйлчилгээ дэмжигдсэн, хоёр цэг заасан үед.
  // Зай нь машины замын урт (lib/route.ts); маршрут тооцоологдож байхад захиалахгүй, үнэ үсрэхээс сэргийлнэ
  const { route: orderRoute, loading: routeLoading } = useRoute(isLatLng(fromPos) ? fromPos : null, isLatLng(toPos) ? toPos : null);
  const quote = quoteDelivery(tariff, serviceId, fromPos, toPos, {
    urgent: cargo.urgent,
    fragile: cargo.fragile,
    handToHand: cargo.handToHand,
  }, orderRoute?.km);
  const autoPriceService = tariff.enabled && AUTO_PRICE_SERVICES.includes(serviceId);
  // 20кг хүртэлх бараа: жингээ сонгоно (5/10/15/20 кг хүртэл)
  const needsWeightChoice = serviceId === "goods";
  const weightMissing = needsWeightChoice && !cargo.weightKg;
  const cargoText = [
    service && (SERVICE_SHORT[service.id] ?? service.label),
    subService?.label,
    cargo.weightKg ? `${cargo.weightKg} кг` : null,
    cargo.fragile && "хэврэг", cargo.handToHand && "гараас гарт", cargo.urgent && "яаралтай",
    cargo.photoUrl && "зурагтай", note.trim() && "тэмдэглэлтэй",
  ].filter(Boolean).join(", ");
  const attached = (gps: boolean, voice: boolean) => [gps ? "GPS хавсаргасан" : "GPS хавсаргаагүй", voice && "Дуут мессеж"].filter(Boolean).join(" · ");

  // ── Явж буй захиалга ─────────────────────────────────────────────────
  const myOrder = orders.find((o) => o.id === myOrderId);
  const tracking = tab === "order" && orderStep === "tracking" && !!myOrderId;
  // Захиалга бөглөж байхад утсан дээр доод цэсийг нууж, дээд мөрөнд "Буцах" гаргана
  const ordering = tab === "order" && !tracking;
  const trackCourierId = myOrder && ["томилогдсон", "авсан"].includes(myOrder.status) ? myOrder.courierId ?? null : null;
  const [courierLoc, setCourierLoc] = useState<CourierLocation | null>(null);
  useEffect(() => {
    setCourierLoc(null);
    if (!trackCourierId) return;
    return watchCourierLocation(trackCourierId, setCourierLoc);
  }, [trackCourierId]);
  const activeCount = orders.filter((o) => o.customerId === userId && isLive(o)).length;

  // Компьютер дээр ард нь бүтэн дэлгэцийн газрын зураг: хянаж байвал тухайн захиалга, үгүй бол бөглөж буй маршрут
  const desktop = useIsDesktop();
  const shown = tracking && myOrder && myOrder.status !== "цуцлагдсан" ? myOrder : null;
  const bgFrom = shown ? (shown.fromLat != null ? { lat: shown.fromLat, lng: shown.fromLng! } : null) : isLatLng(fromPos) ? fromPos : null;
  const bgTo = shown ? (shown.toLat != null ? { lat: shown.toLat, lng: shown.toLng! } : null) : isLatLng(toPos) ? toPos : null;
  const { route: bgRoute } = useRoute(desktop ? bgFrom : null, desktop ? bgTo : null);
  const bgMarkers: MapMarker[] = [];
  if (bgFrom) bgMarkers.push({ pos: bgFrom, kind: "from" });
  if (bgTo) bgMarkers.push({ pos: bgTo, kind: "to" });
  if (shown && courierLoc) bgMarkers.push({ pos: courierLoc, kind: "courier" });

  // ── Захиалга илгээх ──────────────────────────────────────────────────
  const [closedOpen, setClosedOpen] = useState(false);
  // Апп нээлттэй байх хооронд захиалга нээгдсэн байж болох тул хаахын өмнө серверээс дахин асууна.
  // Супер админ role-оор үзэж байвал туршиж болно.
  async function blockedWhileClosed() {
    if (ordersOpen || viewAs) return false;
    if (await onCheckOrdersOpen?.()) return false;
    setClosedOpen(true);
    return true;
  }

  // Захиалга илгээж чадаагүй бол шалтгааныг товчны дээр харуулна
  const [orderError, setOrderError] = useState<string | null>(null);

  /** Захиалах дэлгэц доод цэсгүй: эхний алхмаас буцахад захиалгуудын жагсаалт, цэс гарна */
  function flowBack() {
    if (formStep > 0) goStep((formStep - 1) as FormStep);
    else openTab("history");
  }

  function resetForm() {
    setFromAddr(""); setToAddr(""); setNote("");
    setFromPos(null); setToPos(null); setSubServiceId(null);
    setFromVoice(null); setToVoice(null);
    setCargo(NO_CARGO);
    setBasket([]); setBasketPartnerId(null);
    setQuickId(null);
    picked.current = { from: null, to: null };
    setOrderError(null);
    setGeoErr("");
  }

  /** Маягтыг өгсөн алхмаас нээнэ */
  function openForm(step: FormStep) {
    setMyOrderId(null);
    setOrderStep("form");
    setFormStep(step);
    openTab("order");
  }

  async function handleConfirm() {
    if (blockIfUnverified()) return;
    if (!fromAddr.trim() || !fromPos) return goStep(0);
    if (!toAddr.trim() || !toPos) return goStep(1);
    if (weightMissing) return setCargoOpen(true);
    if (placing || (quote && routeLoading)) return;
    setPlacing(true);
    setOrderError(null);
    try {
      if (await blockedWhileClosed()) return;
      const id = await onAddOrder({
        fromAddress: fromAddr, toAddress: toAddr,
        fromDetail: fromAddr, toDetail: toAddr,
        packageNote: note || "Тэмдэглэлгүй",
        fromVoiceUrl: fromVoice ?? undefined, toVoiceUrl: toVoice ?? undefined,
        fromLat: fromPos.lat, fromLng: fromPos.lng,
        toLat: toPos.lat, toLng: toPos.lng,
        serviceId,
        subServiceId: subServiceId ?? undefined,
        cargoPhotoUrl: cargo.photoUrl,
        weightKg: cargo.weightKg,
        fragile: cargo.fragile,
        urgent: cargo.urgent,
        handToHand: cargo.handToHand ?? false,
        basket,
        basketTotal,
        partnerId: basketPartnerId ?? undefined,
        // Шууд үнэтэй бол шууд төлбөр рүү, үгүй бол оператор үнэ тавина
        price: quote?.price ?? 0, distance: quote?.km ?? 0, autoPriced: !!quote,
        customerName: userName, customerPhone: userPhone, customerId: userId,
      });
      // Байнгын хүргэлт: хаяг нь хэвээр бол цэг, ачааг нь санаж, дараа нь шууд шалгах алхмаас эхэлнэ
      if (quickId) {
        saveQuickOrders(quickOrders.map((q) =>
          q.id === quickId && fullAddress(q.fromAddress, q.fromDetail) === fromAddr && fullAddress(q.toAddress, q.toDetail) === toAddr
            ? { ...q, fromPos, toPos, serviceId, weightKg: cargo.weightKg }
            : q));
      }
      setMyOrderId(id);
      setOrderStep("tracking");
      resetForm();
      setFormStep(0);
      toTop();
    } catch (err) {
      console.error("order", err);
      const msg = (err as { message?: string } | null)?.message ?? "";
      // Серверийн дүрмийн монгол тайлбарыг шууд, техник алдааг ерөнхийд нь
      setOrderError(/[а-яөү]/i.test(msg) ? msg : "Захиалга илгээж чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.");
    } finally {
      setPlacing(false);
    }
  }

  // ── Маягтыг бэлэн өгөгдлөөр эхлүүлэх ─────────────────────────────────
  /** Доод цэсний "Захиалах": хаанаас ч шинэ захиалга эхлүүлнэ */
  function startNewOrder() {
    if (blockIfUnverified()) return;
    // Захиалга харж байсан бол хоосон маягт, үгүй бол бөглөж байснаа үргэлжлүүлнэ
    if (orderStep === "tracking") resetForm();
    openForm(orderStep === "tracking" || !fromAddr || !fromPos ? 0 : !toAddr || !toPos ? 1 : 2);
  }

  function useQuick(qo: QuickOrder) {
    if (blockIfUnverified()) return;
    resetForm();
    setQuickId(qo.id);
    setFromAddr(fullAddress(qo.fromAddress, qo.fromDetail));
    setToAddr(fullAddress(qo.toAddress, qo.toDetail));
    setFromPos(qo.fromPos ?? null);
    setToPos(qo.toPos ?? null);
    setServiceId(qo.serviceId && isActiveService(qo.serviceId) ? qo.serviceId : ACTIVE_SERVICES[0].id);
    setCargo({ ...NO_CARGO, weightKg: qo.weightKg });
    setNote(qo.label);
    openForm(!qo.fromPos ? 0 : !qo.toPos ? 1 : 2);
  }

  /** Газраас авах: хаяг, бүртгэлтэй бол цэг нь бэлэн бөглөгдөнө */
  function pickupFrom(p: Partner) {
    const at = p.lat != null && p.lng != null ? { lat: p.lat, lng: p.lng } : null;
    setFromAddr([p.name, p.address, p.detail].filter(Boolean).join(", "));
    setFromPos(at);
    setFromVoice(null);
    picked.current.from = p.name;
    openForm(at ? 1 : 0);
  }

  function confirmBasket(items: BasketItem[]) {
    if (blockIfUnverified() || !shopPartner) return;
    setBasket(items);
    setBasketPartnerId(shopPartner.id);
    setServiceId("goods");
    setSubServiceId(SUB_BY_CATEGORY[shopPartner.category] ?? "shop");
    pickupFrom(shopPartner);
    setShopPartner(null);
  }

  function orderFromPartner(p: Partner) {
    if (blockIfUnverified()) return;
    resetForm();
    pickupFrom(p);
  }

  /** Өмнөх захиалгыг ижил хаяг, үйлчилгээгээр дахин захиална */
  function repeatOrder(o: Order) {
    if (blockIfUnverified()) return;
    resetForm();
    // Түр хаалттай үйлчилгээ байсан бол хаягийг нь бөглөөд үйлчилгээг шинээр сонгуулна
    const available = !o.serviceId || isActiveService(o.serviceId);
    setServiceId(available && o.serviceId ? o.serviceId : ACTIVE_SERVICES[0].id);
    setSubServiceId(available ? o.subServiceId ?? null : null);
    setFromAddr(fullAddress(o.fromAddress, o.fromDetail));
    setToAddr(fullAddress(o.toAddress, o.toDetail));
    const from = o.fromLat != null ? { lat: o.fromLat, lng: o.fromLng! } : null;
    const to = o.toLat != null ? { lat: o.toLat, lng: o.toLng! } : null;
    setFromPos(from);
    setToPos(to);
    setCargo({ fragile: !!o.fragile, urgent: false, handToHand: !!o.handToHand, weightKg: available ? o.weightKg : undefined });
    openForm(!from ? 0 : !to ? 1 : 2);
  }

  function applyPick(pos: LatLng) {
    if (pickerFor) picked.current[pickerFor] = null;
    if (pickerFor === "from") {
      setFromPos(pos);
      if (!fromAddr.trim()) setFromAddr("Газрын зураг дээр заасан цэг");
    } else if (pickerFor === "to") {
      setToPos(pos);
      if (!toAddr.trim()) setToAddr("Газрын зураг дээр заасан цэг");
    }
    setGeoErr("");
    setPickerFor(null);
  }

  const nav: TabItem<NavKey>[] = [
    { key: "history", label: "Захиалгууд", icon: ClipboardList, badge: activeCount },
    { key: "places", label: "Газрууд", icon: Store },
    { key: "help", label: "Тусламж", icon: CircleHelp },
    { key: "settings", label: "Профайл", icon: UserIcon },
  ];
  const navValue: NavKey | null = tab === "order" ? (tracking ? "history" : null) : tab;
  const onNav = (key: NavKey) => (key === "help" ? setHelpOpen(true) : openTab(key));

  function renderForm() {
    const step = ORDER_STEPS[formStep];
    const isFrom = formStep === 0;
    const target = isFrom ? "from" : "to";
    const addr = isFrom ? fromAddr : toAddr;
    const setAddr = isFrom ? setFromAddr : setToAddr;
    const setPos = isFrom ? setFromPos : setToPos;
    const pos = isFrom ? fromPos : toPos;
    const ready = !!addr.trim() && !!pos;
    // Илгээгч өөрөө байгаа газраасаа GPS авна. Дэлгүүр, хүргэх хаягийг газрын зураг дээр заана
    const gps = isFrom && !partners.some((p) => fromAddr.startsWith(p.name));
    return (
      <div className="space-y-[9px]">
        {formStep > 0 && <FlowBack onClick={flowBack} label="Хүргэлт захиалах" className="hidden md:inline-flex" />}
        <StepPills steps={ORDER_PILLS} current={formStep} currentLabel={step.now} label="Захиалгын алхам" />
        <OrderScene kind={step.scene} amount={quote?.price} />
        <div className="space-y-1.5 pb-0.5">
          <h1 ref={headingRef} tabIndex={-1} className={titleCls}>{step.title}</h1>
          {formStep === 2 && <p className="text-[14px] leading-[18px] text-muted-foreground">Хоёр хаяг болон төлбөрийн дүнгээ шалгаарай.</p>}
        </div>

        {/* ── 1–2. Авах / Хүргэх хаяг ── */}
        {formStep < 2 && (
          <>
            {!isFrom && (
              <div className="flex items-center gap-2.5 rounded-[15px] bg-secondary px-3 py-1.5">
                <span className="w-8 h-8 shrink-0 flex items-center justify-center text-primary"><FlowIcon name="origin" /></span>
                <div className="min-w-0 flex-1 space-y-0.5 font-semibold">
                  <p className="text-[11px] leading-[14px] text-muted-foreground">Авах хаяг · Баталсан</p>
                  <p className="text-[14px] leading-[18px] truncate">{fromAddr}</p>
                </div>
                <button type="button" onClick={() => goStep(0)} aria-label="Авах хаяг засах" className="relative after:absolute after:-inset-3 text-[12px] leading-[15px] font-bold text-primary">Засах</button>
              </div>
            )}
            <AddressSearch
              key={target}
              target={target}
              value={{ addr, pos }}
              onChange={(v, isPick) => {
                if (v.addr !== undefined) {
                  setAddr(v.addr);
                  const name = picked.current[target];
                  if (isPick) picked.current[target] = v.addr;
                  else if (!v.addr.trim() || (name && !v.addr.startsWith(name))) {
                    picked.current[target] = null;
                    setPos(null);
                  }
                }
                if (v.pos !== undefined) setPos(v.pos);
              }}
              candidates={placeCandidates}
              onOpenMap={() => setPickerFor(target)}
              onMyLocation={() => locateMe(target)}
              locating={locating}
              geoErr={geoErr}
              gps={gps}
              next={!addr.trim() ? "addr" : !pos ? "pos" : null}
            >
              <VoiceRecorder key={`v-${target}`} value={isFrom ? fromVoice : toVoice} onChange={isFrom ? setFromVoice : setToVoice} />
              <div className="px-[9px] py-2">
                <div className="flex items-center gap-2 rounded-[13px] bg-secondary text-primary px-3 py-[7px]" role="status">
                  <span className={`w-[22px] h-[22px] shrink-0 rounded-full flex items-center justify-center ${ready ? "bg-primary text-primary-foreground" : "border-2 border-primary/30"}`}>
                    {ready && <FlowIcon name="checkSmall" />}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[12px] leading-[15px] font-bold">{ready ? "Амжилттай бөглөлөө" : "Дутуу байна"}</p>
                    <p className="text-[11px] leading-[14px] font-medium">
                      {ready
                        ? isFrom ? "Авах хаяг болон GPS байршил бүрэн." : "Хүргэх хаяг болон байршлын цэг бүрэн."
                        : !addr.trim() ? (isFrom ? "Авах хаягаа бичнэ үү." : "Хүргэх хаягаа бичнэ үү.") : gps ? "GPS байршлаа хавсаргана уу." : "Газрын зураг дээр цэгээ заана уу."}
                    </p>
                  </div>
                </div>
              </div>
            </AddressSearch>

            {isFrom && quickOrders.length > 0 && <div className="pt-2"><QuickOrders onUse={useQuick} /></div>}

            <BottomBar panel>
              <button
                type="button"
                onClick={() => {
                  // Дутуу бол дутуу зүйлийг нь шууд нээнэ
                  if (!addr.trim()) document.getElementById(`addr-${target}`)?.focus();
                  else if (pos) goStep(isFrom ? 1 : 2);
                  else if (gps && !geoErr) void locateMe("from");
                  else setPickerFor(target);
                }}
                disabled={locating}
                className={`${mainBtn} ${ready ? "hv-next" : ""}`}
              >
                {isFrom ? "Үргэлжлүүлэх" : "Хүргэх хаягийг батлах"} <FlowIcon name="arrow" />
              </button>
            </BottomBar>
          </>
        )}

        {/* ── 3. Шалгаж батлах ── */}
        {formStep === 2 && (
          <>
            <OrderCard>
              <OrderRow n={1} state={fromPos ? undefined : "next"} label="Авах хаяг" sub={attached(!!fromPos, !!fromVoice)} action={<button type="button" onClick={() => goStep(0)} aria-label="Авах хаяг засах" className={chipBtn}>Засах</button>}>{fromAddr}</OrderRow>
              <OrderRow n={2} state={fromPos && !toPos ? "next" : undefined} label="Хүргэх хаяг" sub={attached(!!toPos, !!toVoice)} action={<button type="button" onClick={() => goStep(1)} aria-label="Хүргэх хаяг засах" className={chipBtn}>Засах</button>}>{toAddr}</OrderRow>
              <OrderRow n={3} state={fromPos && toPos && weightMissing ? "next" : undefined} label="Юу хүргүүлэх вэ?" action={<button type="button" onClick={() => setCargoOpen(true)} aria-label="Ачаагаа сонгох" className={chipBtn}>{weightMissing ? "Сонгох" : "Засах"}</button>}>{cargoText}</OrderRow>
              {basket.length > 0 && (
                <OrderRow n={4} label={`${basketPartner?.name ?? "Сагс"} · ${basketTotal.toLocaleString()} ₮`} sub="Барааны төлбөрийг газарт нь төлнө." action={<button type="button" onClick={clearBasket} className={chipBtn}>Хасах</button>}>
                  {basket.map((i) => `${i.name} × ${i.qty}`).join(", ")}
                </OrderRow>
              )}
              <OrderNotice>
                {quote || autoPriceService
                  ? "Төлбөр баталгаажмагц хүргэлтийн цаг тоолж эхэлнэ."
                  : "Оператор үнийг тогтоосны дараа та зөвшөөрөөд төлнө."}
              </OrderNotice>
            </OrderCard>

            <BottomBar dark panel>
              <PayBar flush amount={quote?.price} fallback={autoPriceService ? "—" : undefined} aside={{ label: "Хүргэлтийн цаг", value: <DeliveryTimer /> }}>
                {orderError && <p role="alert" className="rounded-[12px] bg-white/10 px-3 py-2 text-[13px] leading-[18px] font-medium">{orderError}</p>}
                <button type="button" onClick={handleConfirm} disabled={placing || (!!quote && routeLoading)} className={`${mainBtn} hv-next`}>
                  {placing ? <Spinner className="w-5 h-5" />
                    : !fromPos ? "Авах байршлаа хавсаргах"
                    : !toPos ? "Хүргэх цэгээ заах"
                    : weightMissing ? "Ачааны жингээ сонгох"
                    : <>Хүргэлт баталгаажуулах <FlowIcon name="check" /></>}
                </button>
              </PayBar>
            </BottomBar>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col">
      {/* Дээд мөр: захиалга өгөх, хянах үед "Буцах", бусад үед лого. Компьютер дээр цэс энд байна */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-md md:border-b border-border pt-[env(safe-area-inset-top)]">
        <div className="max-w-[440px] md:max-w-none mx-auto h-14 px-6 flex items-center justify-between gap-3">
          <div className="md:hidden">
            {ordering ? <FlowBack onClick={flowBack} label="Хүргэлт захиалах" className="inline-flex" />
              : tracking ? <FlowBack onClick={() => openTab("history")} label="Миний захиалга" className="inline-flex" />
              : <Logo size="sm" />}
          </div>
          <div className="hidden md:block"><Logo size="sm" /></div>
          <nav aria-label="Үндсэн цэс" className="hidden md:flex items-center gap-1 ml-auto">
            {nav.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => onNav(t.key)}
                aria-current={navValue === t.key ? "page" : undefined}
                className={`h-11 px-3 lg:px-4 rounded-full text-[14px] leading-[18px] font-semibold inline-flex items-center gap-1.5 transition-colors ${navValue === t.key ? "bg-secondary text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"}`}
              >
                {t.label}
                {!!t.badge && <span className="min-w-5 h-5 px-1 bg-primary rounded-full text-primary-foreground text-[11px] leading-none font-bold inline-flex items-center justify-center tabular">{t.badge}</span>}
              </button>
            ))}
            {!ordering && (
              <button type="button" onClick={startNewOrder} className="ml-2 h-11 px-4 rounded-full bg-primary text-primary-foreground text-[14px] leading-[18px] font-bold inline-flex items-center gap-1.5 hover:bg-primary/90 transition-colors">
                <Plus className="w-4 h-4" strokeWidth={2.5} /> Захиалах
              </button>
            )}
          </nav>
          {/* Захиалах дэлгэц доод цэсгүй тул явж буй захиалга руу эндээс орно */}
          {ordering && activeCount > 0 && (
            <button type="button" onClick={() => openTab("history")} className={`md:hidden ${chipBtn}`}>Идэвхтэй {activeCount}</button>
          )}
        </div>
      </header>

      {/* Компьютер: бүтэн дэлгэцийн газрын зураг (самбарын ард) */}
      {desktop && (
        <div className="fixed inset-x-0 bottom-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-0">
          <Suspense fallback={<div className="absolute inset-0 bg-secondary animate-pulse" />}>
            <MapView className="absolute inset-0" markers={bgMarkers} route={bgRoute?.path} fit={bgMarkers.length > 0} zoom={14} panelRight={PANEL_PX} />
          </Suspense>
        </div>
      )}

      <div ref={panelRef} className={`flex-1 max-w-[440px] mx-auto w-full px-6 pt-1 md:pt-5 ${ordering ? "pb-44" : "pb-32"} md:fixed md:z-20 md:right-6 md:top-[calc(3.5rem+1.5rem)] md:bottom-6 md:w-[30rem] md:max-w-none md:mx-0 md:overflow-y-auto md:overscroll-contain md:rounded-2xl md:border md:border-border md:bg-background md:shadow-2xl ${ordering ? "md:pb-40" : "md:pb-8"}`}>
        {phoneUnverified && (
          <div className="mb-3">
            <OrderCard>
              <OrderRow
                n={<Smartphone className="w-3.5 h-3.5" strokeWidth={2.2} />}
                label="Утас баталгаажаагүй"
                action={<button type="button" onClick={() => onRequestVerify?.()} className={softBtn}>Баталгаажуулах</button>}
              >
                <span className="text-[12px] leading-[16px] font-medium">Шинэ захиалга өгөхийн тулд утсаа баталгаажуулна уу.</span>
              </OrderRow>
            </OrderCard>
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={tracking ? "tracking" : tab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            {ordering && renderForm()}

            {tracking && (myOrder ? (
              <OrderTracking
                key={myOrder.id}
                order={myOrder}
                partners={partners}
                bankInfo={bankInfo}
                courierLoc={courierLoc}
                courierDocs={courierDocs}
                courierRating={courierRating}
                testPayments={testPayments}
                viewAs={viewAs}
                userId={userId}
                userPhone={userPhone}
                onConfirmOrder={onConfirmOrder}
                onCreatePayment={onCreatePayment}
                onCheckPayment={onCheckPayment}
                onMarkPaid={onMarkPaid}
                onRate={onRate}
                onFeedback={onFeedback}
                onCancel={setCancelTarget}
                onRepeat={repeatOrder}
                onNew={startNewOrder}
                onDone={() => openTab("history")}
              />
            ) : (
              <div className="py-24 flex justify-center text-primary"><Spinner className="w-7 h-7" /></div>
            ))}

            {tab === "places" && <PlacesTab partners={partners} products={products} onShop={setShopPartner} onOrder={orderFromPartner} />}

            {tab === "history" && (
              <div className="space-y-6">
                <OrderHistory
                  orders={orders}
                  userId={userId}
                  onTrack={(id) => { setMyOrderId(id); setOrderStep("tracking"); openTab("order"); }}
                  onRepeat={repeatOrder}
                  onNew={startNewOrder}
                />
                <QuickOrders onUse={useQuick} />
              </div>
            )}

            {tab === "settings" && (
              <div className="space-y-4">
                <SettingsPage userId={userId} userName={userName} userPhone={userPhone} viewAs={viewAs} onLogout={onLogout} phoneVerified={phoneVerified} onPhoneChanged={onPhoneChanged} />
                <InstallButton variant="card" />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <PartnerShop
        partner={shopPartner}
        products={products.filter((pr) => pr.partnerId === shopPartner?.id)}
        initial={basketPartnerId && basketPartnerId === shopPartner?.id ? basket : []}
        onClose={() => setShopPartner(null)}
        onConfirm={confirmBasket}
      />

      {/* Газрын зураг дээр цэг заах */}
      <AnimatePresence>
        {pickerFor && (
          <LocationPicker
            target={pickerFor}
            initial={pickerFor === "from" ? fromPos : toPos}
            onPick={applyPick}
            onClose={() => setPickerFor(null)}
          />
        )}
      </AnimatePresence>

      {service && (
        <CargoSheet
          open={cargoOpen}
          onClose={() => setCargoOpen(false)}
          service={service}
          onService={pickService}
          subId={subServiceId}
          onSub={setSubServiceId}
          cargo={cargo}
          onCargo={setCargo}
          note={note}
          onNote={setNote}
          needsWeight={needsWeightChoice}
          tariff={tariff}
          autoPrice={autoPriceService}
          quote={quote}
        />
      )}

      <Sheet
        open={closedOpen}
        onClose={() => setClosedOpen(false)}
        title={CLOSED_TEXT}
        footer={<button type="button" onClick={() => setClosedOpen(false)} className={mainBtn}>Ойлголоо</button>}
      >
        <p className="text-[14px] leading-[20px] text-muted-foreground">Таны бөглөсөн захиалга хадгалагдсан. Нээгдмэгц үргэлжлүүлээд илгээж болно.</p>
        <OrderCard><MenuRow icon={Phone} label={PHONES[0].label} sub="Яаралтай бол залгаарай" href={`tel:${PHONES[0].tel}`} /></OrderCard>
      </Sheet>

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Захиалга цуцлах уу?"
        body="Цуцалсан захиалгыг сэргээх боломжгүй."
        cancelLabel="Үгүй"
        confirmLabel="Тийм, цуцлах"
        onConfirm={() => { if (cancelTarget) onCancelOrder(cancelTarget); }}
        onClose={() => setCancelTarget(null)}
      />

      {!ordering && <TabBar className="md:hidden" items={nav} value={navValue} onChange={onNav} center={{ label: "Захиалах", onClick: startNewOrder }} />}

      <HelpModal open={helpOpen} title="Хэрхэн захиалах вэ?" steps={HELP_STEPS} onClose={() => setHelpOpen(false)}>
        <OrderCard>
          {PHONES.map((p, i) => <MenuRow key={p.tel} icon={Phone} label={p.label} sub={i === 0 ? `Оператор · өдөр бүр ${WORK_HOURS}` : undefined} href={`tel:${p.tel}`} />)}
        </OrderCard>
      </HelpModal>
    </div>
  );
}
