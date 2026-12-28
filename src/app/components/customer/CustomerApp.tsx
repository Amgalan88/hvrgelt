import { InstallButton } from "../shared/InstallApp";
import { NotifyCard } from "../shared/NotifyCard";
import { useUndo } from "../shared/Undo";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { useEffect, useMemo, useRef, useState, lazy, Suspense, type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MapPin, ArrowRight, Clock, Phone, X, Home, Search, Store, Plus, ChevronDown, User as UserIcon } from "lucide-react";
import type { Order, OrderStatus, CourierDocs, BasketItem, PartnerProduct } from "../shared/types";
import type { PaymentIntent, NewOrder } from "../shared/store";
import { quoteDelivery, roadKm, AUTO_PRICE_SERVICES, type Tariff } from "../../lib/pricing";
import { useUser, type QuickOrder } from "../shared/UserContext";
import { Spinner } from "../shared/Spinner";
import { SettingsPage } from "./SettingsPage";
import { OrderHistory } from "./OrderHistory";
import { PARTNER_CATEGORIES, type Partner, type PartnerCategory } from "./partners";
import { ACTIVE_SERVICES, isActiveService, serviceById, subServiceById } from "./services";
import { SERVICE_SHORT } from "./ServicePick";
import { CargoSheet } from "./CargoSheet";
import { OrderCard, OrderNotice, OrderRow, chipBtn, mainBtn, softBtn } from "../shared/OrderCard";
import { FlowIcon } from "../shared/FlowIcon";
import { StepPills } from "../shared/StepPills";
import { OrderScene, type SceneKind } from "../shared/OrderScene";
import { DeliveryTimer, PayBar } from "../shared/PayBar";
import { VoicePlayer, VoiceRecorder } from "../shared/VoiceNote";
import { CourierProfileModal } from "./CourierProfileModal";
import type { CargoInfo } from "./CargoDetails";
import { PaymentPanel } from "./PaymentPanel";
import { DeliveredCelebration } from "./DeliveredCelebration";
import { PartnerShop } from "./PartnerShop";
import { cloudinaryUrl } from "../../lib/cloudinary";
import { Logo } from "../shared/Logo";
import { useFirstVisitHelp, HelpButton, HelpModal } from "../shared/HelpGuide";
import { LocationPicker } from "./LocationPicker";
import { AddressSearch } from "./AddressSearch";
import type { PlaceResult } from "../../lib/places";
import { routeUrl, isLatLng, watchCourierLocation, agoText, currentPosition, geoErrorText, type GeoError, type LatLng, type CourierLocation } from "../../lib/geo";
import type { MapMarker } from "../shared/MapView";
import { useRoute } from "../../lib/route";
import { LAUNCH_TEXT } from "../../lib/contact";

const MapView = lazy(() => import("../shared/MapView"));

/** Компьютер / таблет (md+) — газрын зураг бүтэн дэлгэцээр, самбар баруун талд */
const DESKTOP_MQ = "(min-width: 768px)";
const PANEL_PX = 480 + 24; // самбарын өргөн (30rem) + захын зай
function useIsDesktop(): boolean {
  const [desk, setDesk] = useState(() => typeof window !== "undefined" && window.matchMedia(DESKTOP_MQ).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MQ);
    const on = () => setDesk(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desk;
}

const CUSTOMER_HELP_STEPS = [
  "Юу хүргүүлэхээ сонгоод авах хаягаа оруулна. Газрын зураг дээр цэгээ заавал хүргэгч шууд олно.",
  "Хүргэх хаягаа мөн адил оруулна. Буцаж засахдаа дээд талын алхмыг дарна.",
  "Захиалгаа шалгаад батална. Хоёр цэг заасан бол үнэ шууд гарна, үгүй бол оператор хэдэн минутад тогтооно.",
  "Апп дээрээ төлбөрөө төлнө. Төлбөр баталгаажсанаас хойш хүргэлтийн цаг тоолж эхэлнэ.",
  "Хүргэгч томилогдож, ачааг хүргэнэ. Хаана яваа нь газрын зураг дээр харагдана.",
];

type AppTab = "order" | "places" | "history" | "settings";
const TAB_TITLE: Record<AppTab, string> = { order: "Захиалга", places: "Газрууд", history: "Миний захиалгууд", settings: "Профайл" };

/** Захиалах 3 алхам: авах хаяг → хүргэх хаяг → шалгаж батлах */
type FormStep = 0 | 1 | 2;
const ORDER_STEPS: { pill: string; now: string; title: string; scene: SceneKind }[] = [
  { pill: "Авах", now: "Авах хаяг", title: "Авах хаягаа оруулна уу", scene: "pickup" },
  { pill: "Хүргэх", now: "Хүргэх хаяг", title: "Хүргэх хаягаа оруулна уу", scene: "dropoff" },
  { pill: "Батлах", now: "Батлах", title: "Захиалгаа шалгаарай", scene: "payment" },
];
const ORDER_PILLS = ORDER_STEPS.map((x) => x.pill);
type OrderStep = "form" | "tracking";
const STEP_TITLE = "text-[min(28px,calc((100vw-48px)*0.08))] leading-[1.25] tracking-[-0.03em] font-bold focus:outline-none";
/** Хуучин ноорог, өмнөх захиалга дахь тусдаа "байр, тоот"-ыг нэг хаяг болгоно */
function fullAddress(addr?: string, detail?: string): string {
  return detail && detail !== addr ? [addr, detail].filter(Boolean).join(", ") : addr ?? "";
}

/**
 * Захиалгын төлөв бүрийг үйлчлүүлэгчийн хэлээр:
 *  - action: үйлчлүүлэгч ямар нэг зүйл хийх ёстой ("Таны ээлж")
 *  - wait:   бусад хүн ажиллаж байна, хүлээнэ
 */
type StatusTone = "action" | "wait" | "done" | "cancelled";
interface StatusView {
  tone: StatusTone;
  /** Одоо хэн юу хийж байгаа — жижиг мөр */
  who: string;
  title: string;
  body: string;
}

function statusView(o: Order): StatusView {
  switch (o.status) {
    case "шинэ":
      return { tone: "wait", who: "Оператор ажиллаж байна", title: "Үнийг тогтоож байна", body: "Оператор таны захиалгыг харж хүргэлтийн үнийг тогтооно. Ихэвчлэн хэдэн минут болно." };
    case "үнэ батлах":
      return { tone: "action", who: "Таны ээлж", title: "Үнийг зөвшөөрнө үү", body: "Хүргэлтийн үнэ тогтоогдлоо. Зөвшөөрсний дараа төлбөрөө хийнэ." };
    case "төлбөр хүлээж байна":
      return { tone: "action", who: "Таны ээлж", title: "Төлбөрөө хийнэ үү", body: `Доорх аргаар ₮${o.price.toLocaleString()} төлөхөд хүргэгч хуваарилагдана.` };
    case "жолооч хайж байна":
      return { tone: "wait", who: "Төлбөр орлоо", title: "Хүргэгч хайж байна", body: "Ойр байгаа хүргэгчдэд санал илгээлээ. Эхэлж зөвшөөрсөн нь таны ачааг авна." };
    case "томилогдсон":
      return { tone: "wait", who: "Хүргэгч томилогдлоо", title: "Ачааг авахаар явж байна", body: `${o.courierName ?? "Хүргэгч"} таны ачааг авахаар явж байна.` };
    case "авсан":
      return { tone: "wait", who: "Ачаа хүргэгчийн гарт", title: "Замдаа явж байна", body: "Хүргэгч ирэхэд утсаа авахад бэлэн байгаарай." };
    case "хүргэгдсэн":
      return { tone: "done", who: "Дууссан", title: "Хүргэгдлээ", body: "" };
    default:
      return { tone: "cancelled", who: "Цуцлагдсан", title: "Захиалга цуцлагдсан", body: "Дахин захиалах бол доорх товчийг дарна уу." };
  }
}

/** Үйлчлүүлэгчид харагдах шатууд */
const MILESTONES = ["Төлбөр", "Авах", "Хүргэх"];
function milestoneIdx(status: OrderStatus): number {
  return status === "авсан" ? 2 : status === "жолооч хайж байна" || status === "томилогдсон" ? 1 : 0;
}

/** Төлөв бүрийн дүрслэл */
function sceneFor(status: OrderStatus): SceneKind | null {
  switch (status) {
    case "шинэ":
    case "үнэ батлах":
      return "price";
    case "төлбөр хүлээж байна":
      return "payment";
    case "жолооч хайж байна":
      return "search";
    case "томилогдсон":
      return "pickup";
    case "авсан":
      return "dropoff";
    default:
      return null;
  }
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
    /* хадгалах боломжгүй — энэ удаад л санана */
  }
}

const QUICK_EMOJIS = ["📦", "🧳", "🛒", "☕", "🏪", "📄", "🎁", "🍱", "💊", "👕"];

interface CustomerAppProps {
  /** Захиалга авч эхэлсэн эсэх — хаалттай бол "Нээлт тун удахгүй" */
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
  /** Супер админ role-оор үзэж байна — мэдэгдлийг өөрийн утсанд бүртгэхгүй */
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

/** Дэлгэцийн доод ирмэгийн хэсэг: үндсэн товч үргэлж харагдана. dark: төлбөрийн бараан хувилбар */
function BottomBar({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <div className={`fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)] ${dark ? "bg-[var(--pay)]" : "bg-card border-t border-border"} md:left-auto md:right-[calc(1.5rem+1px)] md:w-[calc(30rem-2px)] md:bottom-[calc(1.5rem+1px)] md:rounded-b-2xl`}>
      <div className={`max-w-[440px] md:max-w-none mx-auto px-6 pb-4 ${dark ? "pt-3.5" : "pt-2.5"}`}>{children}</div>
    </div>
  );
}

/** Буцах товч, гарчиг */
function FlowBack({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={`items-center gap-3 text-[15px] leading-[19px] font-semibold ${className}`}>
      <span className="w-[42px] h-[42px] rounded-full bg-card flex items-center justify-center"><FlowIcon name="back" /><span className="sr-only">Буцах</span></span>
      Хүргэлт захиалах
    </button>
  );
}

// Маршрут — цэг заасан бол газрын зураг (OpenStreetMap), доор нь Google Maps чиглэл.
// Хүргэгчийн байршил ирвэл газрын зураг дээр хөдөлж харагдана.
function RoutePreview({
  from, to, fromPos, toPos, courier,
}: {
  from: string;
  to: string;
  fromPos?: LatLng | null;
  toPos?: LatLng | null;
  courier?: CourierLocation | null;
}) {
  const desktop = useIsDesktop();
  const markers: MapMarker[] = [];
  if (isLatLng(fromPos)) markers.push({ pos: fromPos, kind: "from" });
  if (isLatLng(toPos)) markers.push({ pos: toPos, kind: "to" });
  if (courier) markers.push({ pos: courier, kind: "courier" });
  // Үнийн тооцоотой ижил зай: машины замаар (кэштэй — дахин хүсэлт явахгүй), олдохгүй бол тойм
  const { route } = useRoute(isLatLng(fromPos) ? fromPos : null, isLatLng(toPos) ? toPos : null);
  const km = route?.km ?? (isLatLng(fromPos) && isLatLng(toPos) ? roadKm(fromPos, toPos) : null);

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      {markers.length > 0 && !desktop && (
        <Suspense fallback={<div className="h-60 bg-secondary animate-pulse" />}>
          <MapView className="h-60" markers={markers} route={route?.path} fit />
        </Suspense>
      )}
      {courier && (
        <div className="flex items-center gap-2 px-4 py-2 border-b border-border text-xs">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="font-semibold">Хүргэгчийн байршил</span>
          <span className="text-muted-foreground">· {agoText(courier.updatedAt)}</span>
        </div>
      )}
      <a
        href={routeUrl(fromPos, toPos, from, to)}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between px-4 py-3 hover:bg-secondary/50 transition-colors group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex flex-col items-center gap-1 shrink-0">
            <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
            <div className="w-px h-4 bg-border" />
            <MapPin className="w-3 h-3 text-[var(--logo)]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-foreground leading-relaxed truncate">{from}</p>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed truncate">{to}</p>
          </div>
        </div>
        <span className="shrink-0 text-xs text-primary flex flex-col items-end gap-0.5 ml-3">
          <span className="flex items-center gap-1 group-hover:underline">Google Maps <ArrowRight className="w-3 h-3" /></span>
          {km !== null && <span className="text-muted-foreground tabular">≈ {km < 1 ? `${Math.round(km * 1000)} м` : `${km.toFixed(1)} км`}</span>}
        </span>
      </a>
    </div>
  );
}

export function CustomerApp({ ordersOpen = true, onCheckOrdersOpen, orders, partners, products, bankInfo, courierDocs, courierRating, onAddOrder, tariff, onCancelOrder, onConfirmOrder, onCreatePayment, onCheckPayment, onMarkPaid, testPayments = false, viewAs = false, onRate, onFeedback, myOrderId, setMyOrderId, userName, userId, userPhone, onLogout, phoneVerified = null, onPhoneChanged, phoneUnverified = false, onRequestVerify }: CustomerAppProps) {
  const { savedAddresses, quickOrders, saveQuickOrders, photoUrl } = useUser();
  const { offerUndo } = useUndo();
  const [helpOpen, setHelpOpen] = useFirstVisitHelp("customer");
  const [tab, setAppTab] = useState<AppTab>("order");
  function blockIfUnverified() {
    if (!phoneUnverified) return false;
    onRequestVerify?.();
    return true;
  }
  // Start on form always; if there's an active order go to tracking
  const [orderStep, setOrderStep] = useState<OrderStep>(myOrderId ? "tracking" : "form");
  useEffect(() => {
    if (phoneUnverified && myOrderId) setOrderStep("tracking");
  }, [phoneUnverified, myOrderId]);
  const [draft] = useState(() => readDraft(userId));
  const [fromAddr, setFromAddr] = useState(() => fullAddress(draft.fromAddr, draft.fromDetail));
  const [toAddr, setToAddr] = useState(() => fullAddress(draft.toAddr, draft.toDetail));
  const [note, setNote] = useState(draft.note ?? "");
  const [serviceId, setServiceId] = useState<string>(
    draft.serviceId && isActiveService(draft.serviceId) ? draft.serviceId : ACTIVE_SERVICES[0].id,
  );
  const [subServiceId, setSubServiceId] = useState<string | null>(isActiveService(draft.serviceId) ? draft.subServiceId ?? null : null);
  const [cargo, setCargo] = useState<CargoInfo>({ fragile: false, urgent: false });
  const [basket, setBasket] = useState<BasketItem[]>([]);
  const [basketPartnerId, setBasketPartnerId] = useState<string | null>(null);
  const [shopPartner, setShopPartner] = useState<Partner | null>(null);
  const [courierProfileOpen, setCourierProfileOpen] = useState(false);
  const [fromVoice, setFromVoice] = useState<string | null>(null);
  const [toVoice, setToVoice] = useState<string | null>(null);
  const [cargoOpen, setCargoOpen] = useState(false);
  // Жагсаалтаас сонгосон газрын нэр: хаягийг өөр болгож засвал хуучин байршил нь арилна
  const picked = useRef<{ from: string | null; to: string | null }>({ from: null, to: null });
  // Газрын зураг дээр заасан цэгүүд
  const [fromPos, setFromPos] = useState<LatLng | null>(draft.fromPos ?? null);
  const [toPos, setToPos] = useState<LatLng | null>(draft.toPos ?? null);

  // Маягт өөрчлөгдөх бүрт ноорог хадгална
  useEffect(() => {
    writeDraft(userId, { fromAddr, toAddr, note, serviceId, subServiceId, fromPos, toPos });
  }, [userId, fromAddr, toAddr, note, serviceId, subServiceId, fromPos, toPos]);
  const [pickerFor, setPickerFor] = useState<"from" | "to" | null>(null);
  // Ноорогтой бол хаана хүрснээс нь үргэлжлүүлнэ
  const [formStep, setFormStep] = useState<FormStep>(() => (draft.fromAddr && draft.toAddr ? 2 : draft.fromAddr ? 1 : 0));
  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [locating, setLocating] = useState(false);
  const [geoErr, setGeoErr] = useState("");

  /** Алхам солигдоход дээрээс нь эхэлж, гарчигт фокус өгнө (дэлгэц уншигч шинэ алхмыг хэлнэ) */
  function toTop() {
    window.scrollTo({ top: 0 });
    panelRef.current?.scrollTo({ top: 0 });
  }
  function goStep(n: FormStep) {
    setGeoErr("");
    setFormStep(n);
    toTop();
    setTimeout(() => headingRef.current?.focus({ preventScroll: true }), 60);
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
  // Цуцлахын өмнө асуух — нэг товшилтоор санамсаргүй цуцлагдахаас сэргийлнэ
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);

  // ── Quick orders (one-tap saved shortcuts) ──
  const [placesCat, setPlacesCat] = useState<PartnerCategory | "Бүгд">("Бүгд");
  const [placesSearch, setPlacesSearch] = useState("");
  const [quickEdit, setQuickEdit] = useState(false);
  const [quickModal, setQuickModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [qLabel, setQLabel] = useState("");
  const [qEmoji, setQEmoji] = useState("📦");
  const [qFrom, setQFrom] = useState("");
  const [qFromDetail, setQFromDetail] = useState("");
  const [qTo, setQTo] = useState("");
  const [qToDetail, setQToDetail] = useState("");
  const [placingId, setPlacingId] = useState<string | null>(null);
  const [confirmQO, setConfirmQO] = useState<QuickOrder | null>(null);
  const [placing, setPlacing] = useState(false);

  const basketTotal = basket.reduce((s, i) => s + i.price * i.qty, 0);
  const basketPartner = partners.find((x) => x.id === basketPartnerId);

  const service = serviceById(serviceId);
  const subService = subServiceById(serviceId, subServiceId ?? undefined);

  /**
   * Үйлчилгээ солиход өмнөх үйлчилгээнд бичсэн тэмдэглэл, дэд төрөл,
   * ачааны мэдээлэл цэвэрлэгдэнэ (шинэ үйлчилгээнд хамааралгүй тул).
   * Андуурч солисон бол "Буцаах"-аар бүгд сэргэнэ.
   */
  function pickService(id: string) {
    if (id === serviceId) return;
    const prev = { serviceId, subServiceId, note, cargo };
    const hadInput = !!(subServiceId || note.trim() || cargo.photoUrl || cargo.weightKg != null || cargo.fragile || cargo.urgent);
    setServiceId(id);
    setSubServiceId(null);
    setNote("");
    setCargo({ fragile: false, urgent: false });
    const label = serviceById(id)?.label ?? "Үйлчилгээ";
    offerUndo(
      hadInput ? `${label} — өмнө бичсэн мэдээлэл арилсан` : `${label} сонгогдлоо`,
      () => {
        setServiceId(prev.serviceId);
        setSubServiceId(prev.subServiceId);
        setNote(prev.note);
        setCargo(prev.cargo);
      },
    );
  }

  /** Сагс цэвэрлэх — буцааж болно */
  function clearBasket() {
    const prev = { basket, basketPartnerId };
    setBasket([]);
    setBasketPartnerId(null);
    offerUndo("Сагс хоосорлоо", () => {
      setBasket(prev.basket);
      setBasketPartnerId(prev.basketPartnerId);
    });
  }
  const myOrder = orders.find((o) => o.id === myOrderId);

  // Хаяг хайлтын эх үүсвэр — апп-ын газрууд (байршилтай нь эхэнд), хадгалсан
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

  // Байршлаар шууд үнэ — тариф асаалттай, үйлчилгээ дэмжигдсэн, хоёр цэг заасан үед.
  // Зай нь машины замын урт (lib/route.ts); маршрут тооцоологдож байхад захиалахгүй — үнэ үсрэхээс
  const { route: orderRoute, loading: routeLoading } = useRoute(isLatLng(fromPos) ? fromPos : null, isLatLng(toPos) ? toPos : null);
  const quote = quoteDelivery(tariff, serviceId, fromPos, toPos, {
    urgent: cargo.urgent,
    fragile: cargo.fragile,
    handToHand: cargo.handToHand,
  }, orderRoute?.km);
  const autoPriceService = tariff.enabled && AUTO_PRICE_SERVICES.includes(serviceId);
  // 20кг хүртэлх бараа — жингээ сонгоно (5/10/15/20 кг хүртэл)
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

  const trackCourierId =
    myOrder && ["томилогдсон", "авсан"].includes(myOrder.status) ? myOrder.courierId ?? null : null;
  const [courierLoc, setCourierLoc] = useState<CourierLocation | null>(null);
  useEffect(() => {
    setCourierLoc(null);
    if (!trackCourierId) return;
    return watchCourierLocation(trackCourierId, setCourierLoc);
  }, [trackCourierId]);
  const activeCount = orders.filter((o) => o.customerId === userId && !["хүргэгдсэн", "цуцлагдсан"].includes(o.status)).length;

  // Компьютер дээр: ард нь бүтэн дэлгэцийн газрын зураг — хянаж байвал тухайн захиалга, үгүй бол бөглөж буй маршрут
  const desktop = useIsDesktop();
  // Захиалга бөглөж байхад утсан дээр доод цэсийг нууж, дээд мөрөнд "Буцах" гаргана
  const ordering = tab === "order" && orderStep === "form";
  const tracking = tab === "order" && orderStep === "tracking" && myOrder && myOrder.status !== "цуцлагдсан";
  const bgFrom = tracking ? (myOrder.fromLat != null ? { lat: myOrder.fromLat, lng: myOrder.fromLng! } : null) : isLatLng(fromPos) ? fromPos : null;
  const bgTo = tracking ? (myOrder.toLat != null ? { lat: myOrder.toLat, lng: myOrder.toLng! } : null) : isLatLng(toPos) ? toPos : null;
  const { route: bgRoute } = useRoute(desktop ? bgFrom : null, desktop ? bgTo : null);
  const bgMarkers: MapMarker[] = [];
  if (bgFrom) bgMarkers.push({ pos: bgFrom, kind: "from" });
  if (bgTo) bgMarkers.push({ pos: bgTo, kind: "to" });
  if (tracking && courierLoc) bgMarkers.push({ pos: courierLoc, kind: "courier" });

  // Нээлтийн өмнө: бүртгүүлж, апп-ыг үзэж болно — захиалга илгээхэд мэдэгдэнэ.
  // Супер админ role-оор үзэж байвал туршиж болно.
  const [soonOpen, setSoonOpen] = useState(false);
  // Апп нээлттэй байх хооронд захиалга нээгдсэн байж болох тул хаахын өмнө серверээс дахин асууна.
  const blockedBeforeLaunch = async () => {
    if (ordersOpen || viewAs) return false;
    if (await onCheckOrdersOpen?.()) return false;
    setSoonOpen(true);
    return true;
  };

  // Захиалга илгээж чадаагүй бол шалтгааныг дэлгэцэд харуулна
  const [orderError, setOrderError] = useState<string | null>(null);
  useEffect(() => {
    if (!orderError) return;
    const t = setTimeout(() => setOrderError(null), 8000);
    return () => clearTimeout(t);
  }, [orderError]);
  function showOrderError(err: unknown) {
    console.error("order", err);
    const msg = (err as { message?: string } | null)?.message ?? "";
    // Серверийн дүрмийн монгол тайлбарыг шууд, техник алдааг ерөнхийд нь
    setOrderError(/[а-яөү]/i.test(msg) ? msg : "Захиалга илгээж чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.");
  }

  /** Захиалах дэлгэц доод цэсгүй: эхний алхмаас буцахад захиалгуудын жагсаалт, цэс гарна */
  function flowBack() {
    if (formStep > 0) goStep((formStep - 1) as FormStep);
    else setAppTab("history");
  }

  async function handleConfirm() {
    if (blockIfUnverified()) return;
    if (!fromAddr.trim()) return goStep(0);
    if (!fromPos) return goStep(0);
    if (!toAddr.trim() || !toPos) return goStep(1);
    if (weightMissing) return setCargoOpen(true);
    if (placing || (quote && routeLoading)) return;
    setPlacing(true);
    setOrderError(null);
    try {
      if (await blockedBeforeLaunch()) return;
      const id = await onAddOrder({
        fromAddress: fromAddr, toAddress: toAddr,
        fromDetail: fromAddr, toDetail: toAddr,
        packageNote: note || "Тэмдэглэлгүй",
        fromVoiceUrl: fromVoice ?? undefined, toVoiceUrl: toVoice ?? undefined,
        fromLat: fromPos?.lat, fromLng: fromPos?.lng,
        toLat: toPos?.lat, toLng: toPos?.lng,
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
      setMyOrderId(id);
      setOrderStep("tracking");
      setFromAddr(""); setToAddr(""); setNote("");
      setFromPos(null); setToPos(null); setSubServiceId(null);
      setFromVoice(null); setToVoice(null);
      setFormStep(0);
      toTop();
      setCargo({ fragile: false, urgent: false });
      setBasket([]); setBasketPartnerId(null);
    } catch (err) {
      showOrderError(err);
    } finally {
      setPlacing(false);
    }
  }

  // One-tap order from a saved quick-order shortcut
  async function placeQuickOrder(qo: QuickOrder) {
    if (blockIfUnverified()) return;
    if (placingId) return;
    setPlacingId(qo.id);
    setOrderError(null);
    try {
      if (await blockedBeforeLaunch()) return;
      const id = await onAddOrder({
        fromAddress: qo.fromAddress, toAddress: qo.toAddress,
        fromDetail: qo.fromDetail || qo.fromAddress,
        toDetail: qo.toDetail || qo.toAddress,
        packageNote: qo.label,
        serviceId: ACTIVE_SERVICES[0].id, // хурдан захиалга = бараа хүргэлт
        price: 0, distance: 0, // үнийг оператор тогтооно
        customerName: userName, customerPhone: userPhone, customerId: userId,
      });
      setMyOrderId(id);
      setOrderStep("tracking");
    } catch (err) {
      showOrderError(err);
    } finally {
      setPlacingId(null);
    }
  }

  function openQuickAdd() {
    setEditingId(null);
    setQLabel(""); setQEmoji("📦");
    setQFrom(""); setQFromDetail(""); setQTo(""); setQToDetail("");
    setQuickModal(true);
  }

  function openQuickEdit(qo: QuickOrder) {
    setEditingId(qo.id);
    setQLabel(qo.label); setQEmoji(qo.emoji);
    setQFrom(qo.fromAddress); setQFromDetail(qo.fromDetail);
    setQTo(qo.toAddress); setQToDetail(qo.toDetail);
    setQuickModal(true);
  }

  function handleSaveQuick() {
    if (!qLabel.trim() || !qFrom.trim() || !qTo.trim()) return;
    const item: QuickOrder = {
      id: editingId ?? "qo-" + Date.now(),
      label: qLabel.trim(), emoji: qEmoji,
      fromAddress: qFrom.trim(), fromDetail: qFromDetail.trim(),
      toAddress: qTo.trim(), toDetail: qToDetail.trim(),
    };
    saveQuickOrders(
      editingId ? quickOrders.map((q) => (q.id === editingId ? item : q)) : [...quickOrders, item],
    );
    setQuickModal(false);
  }

  function deleteQuick(id: string) {
    const prev = quickOrders;
    const removed = prev.find((q) => q.id === id);
    saveQuickOrders(prev.filter((q) => q.id !== id));
    offerUndo(`"${removed?.label ?? "Хурдан захиалга"}" устгагдлаа`, () => saveQuickOrders(prev));
  }

  async function confirmPlaceQuick() {
    if (blockIfUnverified()) return;
    if (!confirmQO) return;
    const qo = confirmQO;
    setConfirmQO(null);
    await placeQuickOrder(qo);
  }

  // Start an order from a partner place (pickup pre-filled)
  function openShop(p: Partner) {
    setShopPartner(p);
  }

  function confirmBasket(items: BasketItem[]) {
    if (blockIfUnverified()) return;
    if (!shopPartner) return;
    setBasket(items);
    setBasketPartnerId(shopPartner.id);
    // Сагслахад авах хаяг нь тухайн газар болно
    const fullAddr = [shopPartner.name, shopPartner.address, shopPartner.detail].filter(Boolean).join(", ");
    setFromAddr(fullAddr);
   
    setFromPos(null);
    setFromVoice(null);
    setServiceId("goods");
    // Партнёрын ангилалыг үйлчилгээний дэд төрөл рүү буулгана
    const SUB_BY_CATEGORY: Record<string, string> = {
      "Карго": "cargo",
      "Тээш": "luggage",
      "Зах": "grocery",
      "Дэлгүүр": "shop",
      "Кофе шоп": "grocery",
      "Аптек": "shop",
    };
    setSubServiceId(SUB_BY_CATEGORY[shopPartner.category] ?? "shop");
    setShopPartner(null);
    setOrderStep("form");
    setFormStep(1);
    toTop();
    setAppTab("order");
  }

  function orderFromPartner(p: Partner) {
    if (blockIfUnverified()) return;
    const fullAddr = [p.name, p.address, p.detail].filter(Boolean).join(", ");
    setFromAddr(fullAddr);
   
    setFromPos(null);
    setNote("");
    setFromVoice(null); setToVoice(null);
    setToAddr(""); setToPos(null);
    setOrderStep("form");
    setFormStep(1);
    toTop();
    setAppTab("order");
  }

  function handleNewOrder() {
    setMyOrderId(null);
    setBasket([]); setBasketPartnerId(null);
    setCargo({ fragile: false, urgent: false });
    setFromAddr(""); setToAddr(""); setNote("");
    setFromPos(null); setToPos(null);
    setFromVoice(null); setToVoice(null);
    setFormStep(0);
    setOrderStep("form");
    toTop();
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
    setPickerFor(null);
  }

  /** Доод цэсний "Захиалах" — хаанаас ч шинэ захиалга эхлүүлнэ */
  function startNewOrder() {
    if (blockIfUnverified()) return;
    setAppTab("order");
    if (orderStep === "tracking") handleNewOrder();
    else goStep(0);
  }

  /** Хүргэгдсэн захиалгыг ижил хаяг, үйлчилгээгээр дахин захиална */
  function repeatOrder(o: Order) {
    if (blockIfUnverified()) return;
    setMyOrderId(null);
    // Түр хаалттай үйлчилгээ байсан бол хаягийг нь бөглөөд үйлчилгээг шинээр сонгуулна
    const available = !o.serviceId || isActiveService(o.serviceId);
    setServiceId(available && o.serviceId ? o.serviceId : ACTIVE_SERVICES[0].id);
    setSubServiceId(available ? o.subServiceId ?? null : null);
    setFromAddr(fullAddress(o.fromAddress, o.fromDetail));
    setToAddr(fullAddress(o.toAddress, o.toDetail));
    picked.current = { from: null, to: null };
    setFromPos(o.fromLat != null ? { lat: o.fromLat, lng: o.fromLng! } : null);
    setToPos(o.toLat != null ? { lat: o.toLat, lng: o.toLng! } : null);
    setNote("");
    setFromVoice(null); setToVoice(null);
    setCargo({ fragile: !!o.fragile, urgent: false, handToHand: !!o.handToHand });
    setOrderStep("form");
    setFormStep(available ? 2 : 0);
    setAppTab("order");
    toTop();
  }

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col" style={{ fontFamily: "var(--font-body)" }}>
      {/* Апп-ын дээд мөр */}
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl md:border-b border-border pt-[env(safe-area-inset-top)]">
        <div className="max-w-[440px] md:max-w-none mx-auto h-14 px-6 flex items-center justify-between">
          <div className="md:hidden">{ordering ? (
            <FlowBack onClick={flowBack} className="inline-flex" />
          ) : tab === "order" ? <Logo size="sm" /> : <p className="text-[17px] font-bold">{TAB_TITLE[tab]}</p>}</div>
          <div className="hidden md:block"><Logo size="sm" /></div>
          {/* Компьютер: цэс дээд мөрөнд (утсан дээр доод цэс). Таблет дээр Профайл нь баруун талын зургаар нээгдэнэ */}
          <nav aria-label="Үндсэн цэс" className="hidden md:flex items-center gap-1 ml-auto mr-3">
            {([["order", "Нүүр"], ["places", "Газрууд"], ["history", "Захиалгууд"], ["settings", "Профайл"]] as [AppTab, string][]).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setAppTab(key)}
                aria-current={tab === key ? "page" : undefined}
                className={`h-10 px-2.5 lg:px-3.5 rounded-full text-sm font-semibold items-center gap-1.5 transition-colors ${key === "settings" ? "hidden lg:inline-flex" : "inline-flex"} ${tab === key ? "bg-primary/12 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"}`}
              >
                {label}
                {key === "history" && activeCount > 0 && (
                  <span className="min-w-5 h-5 px-1 bg-primary rounded-full text-primary-foreground text-xs font-bold inline-flex items-center justify-center tabular">{activeCount}</span>
                )}
              </button>
            ))}
            <button onClick={startNewOrder} className="ml-2 h-10 px-4 rounded-full bg-primary text-primary-foreground text-sm font-bold inline-flex items-center gap-1.5 hover:bg-primary/90 transition-colors">
              <Plus className="w-4 h-4" strokeWidth={2.5} /> Захиалах
            </button>
          </nav>
          {/* Захиалах дэлгэц доод цэсгүй тул явж буй захиалга руу эндээс орно */}
          {ordering && activeCount > 0 && (
            <button type="button" onClick={() => setAppTab("history")} className={`md:hidden ${chipBtn}`}>Идэвхтэй {activeCount}</button>
          )}
          <div className={`${ordering ? "hidden md:flex" : "flex"} items-center gap-1`}>
            <HelpButton onClick={() => setHelpOpen(true)} />
            <button
              onClick={() => setAppTab("settings")}
              aria-label="Профайл"
              className="w-9 h-9 rounded-full bg-primary/15 text-primary font-bold text-sm flex items-center justify-center overflow-hidden"
            >
              {photoUrl ? <img src={photoUrl} alt="" className="w-full h-full object-cover" /> : userName[0]}
            </button>
          </div>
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

      {/* Main content */}
      <div ref={panelRef} className="flex-1 max-w-[440px] mx-auto w-full px-6 pt-1 md:pt-5 pb-44 md:fixed md:z-20 md:right-6 md:top-[calc(3.5rem+1.5rem)] md:bottom-6 md:w-[30rem] md:max-w-none md:mx-0 md:overflow-y-auto md:overscroll-contain md:rounded-2xl md:border md:border-border md:bg-background md:shadow-2xl md:pb-40">
       {phoneUnverified && (
         <button
           type="button"
           onClick={() => onRequestVerify?.()}
           className="w-full mb-3 text-left rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3"
         >
           <p className="text-sm font-semibold">Утас баталгаажаагүй</p>
           <p className="text-xs text-muted-foreground mt-0.5">Явж буй захиалгаа харах боломжтой. Шинэ захиалга өгөхийн тулд утсаа баталгаажуулна уу.</p>
         </button>
       )}
       <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >

        {/* ── ORDER TAB ── */}
        {tab === "order" && (
          <>
            {/* FORM: Авах → Хүргэх → Батлах */}
            {orderStep === "form" && (() => {
              const isFrom = formStep === 0;
              const target = isFrom ? "from" : "to";
              const addr = isFrom ? fromAddr : toAddr;
              const setAddr = isFrom ? setFromAddr : setToAddr;
              const setPos = isFrom ? setFromPos : setToPos;
              const pos = isFrom ? fromPos : toPos;
              const ready = !!addr.trim() && !!pos;
              return (
              <div className="space-y-[9px]">
                {formStep > 0 && <FlowBack onClick={flowBack} className="hidden md:inline-flex" />}
                <StepPills steps={ORDER_PILLS} current={formStep} currentLabel={ORDER_STEPS[formStep].now} label="Захиалгын алхам" />
                <OrderScene kind={ORDER_STEPS[formStep].scene} amount={quote?.price} />
                <div className="space-y-1.5 pb-0.5">
                  <h1 ref={headingRef} tabIndex={-1} className={STEP_TITLE}>{ORDER_STEPS[formStep].title}</h1>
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
                                : !addr.trim() ? (isFrom ? "Авах хаягаа бичнэ үү." : "Хүргэх хаягаа бичнэ үү.") : isFrom ? "GPS байршлаа хавсаргана уу." : "Газрын зураг дээр цэгээ заана уу."}
                            </p>
                          </div>
                        </div>
                      </div>
                    </AddressSearch>

                    {isFrom && quickOrders.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold">Давтан захиалах</p>
                            <button onClick={() => setQuickEdit((v) => !v)} className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
                              {quickEdit ? "Болсон" : "Засах"}
                            </button>
                          </div>
                          <div className="flex gap-2 overflow-x-auto -mx-6 px-6 pt-1.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {quickOrders.map((qo) => (
                              <div key={qo.id} className="relative shrink-0">
                                <motion.button
                                  whileTap={{ scale: 0.96 }}
                                  onClick={() => (quickEdit ? openQuickEdit(qo) : setConfirmQO(qo))}
                                  disabled={placingId === qo.id}
                                  className="flex items-center gap-2 bg-card border border-border rounded-2xl pl-2 pr-3.5 py-2 hover:border-primary/50 transition-colors disabled:opacity-50"
                                >
                                  <span className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-lg">{placingId === qo.id ? "…" : qo.emoji}</span>
                                  <span className="text-sm font-medium max-w-[8rem] truncate">{qo.label}</span>
                                </motion.button>
                                {quickEdit && (
                                  <button onClick={() => deleteQuick(qo.id)} aria-label="Устгах" className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-white flex items-center justify-center shadow">
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            ))}
                            <button onClick={openQuickAdd} className="shrink-0 flex items-center gap-1.5 border border-dashed border-border rounded-2xl px-3.5 py-2 text-sm text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors">
                              <Plus className="w-4 h-4" /> Нэмэх
                            </button>
                          </div>
                        </div>
                      )}

                    <BottomBar>
                      <button
                        type="button"
                        onClick={() => {
                          // Дутуу бол дутуу зүйлийг нь шууд нээнэ
                          if (!addr.trim()) document.getElementById(`addr-${target}`)?.focus();
                          else if (pos) goStep(isFrom ? 1 : 2);
                          else if (isFrom && !geoErr) void locateMe("from");
                          else setPickerFor(target);
                        }}
                        disabled={locating}
                        className={mainBtn}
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
                      <OrderRow n={1} label="Авах хаяг" sub={attached(!!fromPos, !!fromVoice)} action={<button type="button" onClick={() => goStep(0)} aria-label="Авах хаяг засах" className={chipBtn}>Засах</button>}>{fromAddr}</OrderRow>
                      <OrderRow n={2} label="Хүргэх хаяг" sub={attached(!!toPos, !!toVoice)} action={<button type="button" onClick={() => goStep(1)} aria-label="Хүргэх хаяг засах" className={chipBtn}>Засах</button>}>{toAddr}</OrderRow>
                      <OrderRow n={3} label="Юу хүргүүлэх вэ?" action={<button type="button" onClick={() => setCargoOpen(true)} aria-label="Ачаагаа сонгох" className={chipBtn}>{weightMissing ? "Сонгох" : "Засах"}</button>}>{cargoText}</OrderRow>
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

                    <BottomBar dark>
                      <PayBar flush amount={quote?.price} fallback={autoPriceService ? "—" : undefined} aside={{ label: "Хүргэлтийн цаг", value: <DeliveryTimer /> }}>
                        <button type="button" onClick={handleConfirm} disabled={placing || (!!quote && routeLoading)} className={mainBtn}>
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
            })()}

            {/* TRACKING — эхлээд "одоо юу болж байна", дараа нь дэлгэрэнгүй */}
            {orderStep === "tracking" && myOrder && (() => {
              const view = statusView(myOrder);
              // Төлбөр төлөхөөс өмнө захиалагч өөрөө цуцална (дараа нь оператор)
              const canCancel = myOrder.status === "шинэ" || myOrder.status === "үнэ батлах" || myOrder.status === "төлбөр хүлээж байна";
              const onTheWay = myOrder.status === "томилогдсон" || myOrder.status === "авсан";
              const paid = onTheWay || myOrder.status === "жолооч хайж байна";
              const svc = serviceById(myOrder.serviceId);
              return (
              <div className="space-y-[9px]">
                {view.tone !== "done" && (
                  <>
                    {view.tone !== "cancelled" && (
                      <>
                        {/* Төлөх хүртэл "3. Батлах" алхамд, төлсний дараа хүргэлтийн шат */}
                        {paid
                          ? <StepPills steps={MILESTONES} current={milestoneIdx(myOrder.status)} label="Хүргэлтийн шат" />
                          : <StepPills steps={ORDER_PILLS} current={2} label="Захиалгын алхам" />}
                        <OrderScene kind={sceneFor(myOrder.status) ?? "dropoff"} amount={myOrder.price} />
                      </>
                    )}
                    <h1 className={`${STEP_TITLE} pb-0.5`} aria-live="polite">{view.title}</h1>
                    <OrderCard>
                      {onTheWay && myOrder.courierName && (
                        <OrderRow
                          label="Таны хүргэгч"
                          sub={myOrder.eta && `Ойролцоогоор ${myOrder.eta}-д`}
                          action={myOrder.courierPhone && <a href={`tel:${myOrder.courierPhone}`} className={softBtn}><Phone className="w-4 h-4" /> Залгах</a>}
                        >
                          <button type="button" onClick={() => setCourierProfileOpen(true)} className="relative after:absolute after:-inset-2.5 underline underline-offset-2">{myOrder.courierName}</button>
                        </OrderRow>
                      )}
                      <OrderRow n={1} label="Авах хаяг">{myOrder.fromDetail || myOrder.fromAddress}</OrderRow>
                      <OrderRow n={2} label="Хүргэх хаяг">{myOrder.toDetail || myOrder.toAddress}</OrderRow>
                      <OrderNotice>{view.body}</OrderNotice>
                    </OrderCard>

                    {myOrder.status === "төлбөр хүлээж байна" ? (
                      <PaymentPanel
                        order={myOrder}
                        bankInfo={bankInfo}
                        createPayment={onCreatePayment}
                        checkPayment={onCheckPayment}
                        test={testPayments}
                        onPaid={(method) => onMarkPaid(myOrder.id, method)}
                      />
                    ) : view.tone === "cancelled" ? (
                      <button type="button" onClick={handleNewOrder} className={mainBtn}>Шинээр захиалах</button>
                    ) : (
                      <PayBar
                        label={paid ? "Төлбөр баталгаажсан ✓" : "Нийт төлбөр"}
                        amount={myOrder.price}
                        aside={{ label: "Хүргэлтийн цаг", value: <DeliveryTimer since={paid ? myOrder.searchingSince : undefined} /> }}
                      >
                        {myOrder.status === "үнэ батлах" && (
                          <button type="button" onClick={() => onConfirmOrder(myOrder.id)} className={mainBtn}>Зөвшөөрөөд төлөх</button>
                        )}
                        {paid && <button type="button" onClick={startNewOrder} className={mainBtn}>Шинээр захиалах</button>}
                      </PayBar>
                    )}
                  </>
                )}

                {!viewAs && (view.tone === "wait" || view.tone === "action") && (
                  <NotifyCard role="customer" userId={userId} />
                )}

                {/* Барааны төлбөрийн QR — тухайн газарт төлнө */}
                {(myOrder.basket?.length ?? 0) > 0 && onTheWay && (() => {
                  const shop = partners.find((x) => x.id === myOrder.partnerId);
                  return (
                    <div className="bg-card border border-primary/30 rounded-2xl p-4 space-y-2.5">
                      <p className="text-sm font-bold">Барааны төлбөр — ₮{(myOrder.basketTotal ?? 0).toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">
                        {shop?.name ?? "Тухайн газар"}-т доорх QR-аар төлнө үү. Хүргэлтийн төлбөр аль хэдийн төлөгдсөн.
                      </p>
                      {shop?.paymentQrUrl ? (
                        <img src={shop.paymentQrUrl} alt="Газрын төлбөрийн QR" className="w-40 h-40 mx-auto rounded-xl bg-white p-2 border border-border" />
                      ) : (
                        <p className="text-xs text-amber-500">Энэ газар QR-аа байршуулаагүй байна — бэлнээр төлнө.</p>
                      )}
                    </div>
                  );
                })()}

                {/* Хүргэгдлээ — баяр хүргэе, үнэлгээ, санал */}
                {myOrder.status === "хүргэгдсэн" && (
                  <DeliveredCelebration
                    order={myOrder}
                    userPhone={userPhone}
                    onRate={onRate}
                    onFeedback={onFeedback}
                    onDone={handleNewOrder}
                  />
                )}

                {courierProfileOpen && myOrder.courierName && (
                  <CourierProfileModal
                    name={myOrder.courierName}
                    phone={myOrder.courierPhone ?? ""}
                    docs={courierDocs(myOrder.courierId)}
                    rating={courierRating(myOrder.courierId)}
                    onClose={() => setCourierProfileOpen(false)}
                  />
                )}

                {/* 5. Маршрут */}
                {view.tone !== "cancelled" && (
                  <RoutePreview
                    from={myOrder.fromDetail || myOrder.fromAddress}
                    to={myOrder.toDetail || myOrder.toAddress}
                    fromPos={myOrder.fromLat != null ? { lat: myOrder.fromLat, lng: myOrder.fromLng! } : null}
                    toPos={myOrder.toLat != null ? { lat: myOrder.toLat, lng: myOrder.toLng! } : null}
                    courier={courierLoc}
                  />
                )}

                {/* 6. Дэлгэрэнгүй — хэрэгтэй үед л нээнэ */}
                <details className="group bg-card border border-border rounded-2xl">
                  <summary className="flex items-center justify-between px-4 py-3.5 cursor-pointer list-none text-sm font-semibold">
                    Захиалгын дэлгэрэнгүй
                    <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <dl className="px-4 pb-4 space-y-2.5 text-sm border-t border-border pt-3">
                    <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Дугаар</dt><dd className="font-mono">#{myOrder.id}</dd></div>
                    {svc && <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Үйлчилгээ</dt><dd className="text-right">{svc.label}</dd></div>}
                    <div className="flex justify-between gap-4"><dt className="text-muted-foreground shrink-0">Авах</dt><dd className="text-right">{myOrder.fromDetail || myOrder.fromAddress}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-muted-foreground shrink-0">Хүргэх</dt><dd className="text-right">{myOrder.toDetail || myOrder.toAddress}</dd></div>
                    {myOrder.packageNote && myOrder.packageNote !== "Тэмдэглэлгүй" && (
                      <div className="flex justify-between gap-4"><dt className="text-muted-foreground shrink-0">Тэмдэглэл</dt><dd className="text-right">{myOrder.packageNote}</dd></div>
                    )}
                    {(myOrder.fromVoiceUrl || myOrder.toVoiceUrl) && (
                      <div className="space-y-2">
                        <VoicePlayer url={myOrder.fromVoiceUrl} label="Авах хаягийн дуут мессеж" />
                        <VoicePlayer url={myOrder.toVoiceUrl} label="Хүргэх хаягийн дуут мессеж" />
                      </div>
                    )}
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">Хүргэлтийн үнэ</dt>
                      <dd className="font-semibold tabular">{myOrder.price > 0 ? `₮${myOrder.price.toLocaleString()}` : "Тогтоогдоогүй"}</dd>
                    </div>
                    <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Захиалсан</dt><dd className="tabular">{myOrder.createdAt}</dd></div>
                  </dl>
                </details>

                {/* Цуцлах — туслах үйлдэл, анхаарал татахгүй */}
                {canCancel && (
                  <button
                    onClick={() => setCancelTarget(myOrder.id)}
                    className="w-full text-sm text-muted-foreground hover:text-destructive py-2 transition-colors"
                  >
                    Захиалга цуцлах
                  </button>
                )}

              </div>
              );
            })()}
          </>
        )}

        {/* ── HISTORY TAB ── */}
        {/* ── PLACES TAB ── */}
        {tab === "places" && (
          <div className="space-y-3">
            <div>
              <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1.4rem" }}>Газрууд</h2>
              <p className="text-muted-foreground text-sm mt-0.5">Карго, дэлгүүр, захаас шууд хүргүүл</p>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                value={placesSearch}
                onChange={(e) => setPlacesSearch(e.target.value)}
                placeholder="Байр, гудамж, байгууллага хайх"
                className="w-full min-h-11 bg-card border border-border rounded-2xl pl-9 pr-4 text-sm focus:outline-none focus:border-primary/50 transition-colors"
              />
              {placesSearch && (
                <button onClick={() => setPlacesSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category chips — hidden when searching */}
            {!placesSearch && (
              <div className="flex gap-2 overflow-x-auto -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {[{ key: "Бүгд" as const, emoji: "" }, ...PARTNER_CATEGORIES.filter((c) => partners.some((p) => p.category === c.key))].map((c) => (
                  <button
                    key={c.key}
                    onClick={() => setPlacesCat(c.key)}
                    className={`shrink-0 min-h-11 flex items-center gap-1.5 px-4 rounded-full border text-sm font-semibold transition-all ${placesCat === c.key ? "bg-primary text-primary-foreground border-primary shadow-sm" : "bg-card border-border text-muted-foreground hover:text-foreground hover:border-primary/40"}`}
                  >
                    {c.emoji && <span>{c.emoji}</span>} {c.key}
                  </button>
                ))}
              </div>
            )}

            {/* Partner list */}
            {(() => {
              const q = placesSearch.toLowerCase();
              const filtered = placesSearch
                ? partners.filter(p => p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q) || p.detail.toLowerCase().includes(q))
                : partners.filter(p => placesCat === "Бүгд" || p.category === placesCat);
              return (
            <div className="space-y-2">
              {filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Store className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">{placesSearch ? `"${placesSearch}" олдсонгүй` : "Одоогоор бүртгэлтэй газар алга"}</p>
                </div>
              ) : (
                filtered.map((p, i) => (
                  <motion.div
                    key={p.id}
                    className="bg-card border border-border rounded-2xl overflow-hidden"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.2, ease: "easeOut" }}
                  >
                    {p.image && (
                      <div className="relative w-full h-36 overflow-hidden">
                        <img
                          src={cloudinaryUrl(p.image!, 700)}
                          alt={p.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                        <span className="absolute bottom-2 left-3 text-white text-xs font-medium opacity-80">{p.category}</span>
                      </div>
                    )}
                    <div className="p-3 flex items-center gap-3">
                      {!p.image && (
                        <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center text-2xl shrink-0">
                          {p.emoji}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold">{p.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{p.address}{p.detail ? ` · ${p.detail}` : ""}</p>
                      </div>
                      {products.some((pr) => pr.partnerId === p.id && pr.inStock) ? (
                        <button
                          onClick={() => openShop(p)}
                          className="shrink-0 text-sm bg-primary text-primary-foreground px-4 py-2 rounded-xl flex items-center gap-1.5 hover:bg-primary/90 active:scale-95 transition-all"
                          style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
                        >
                          Бараа үзэх <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => orderFromPartner(p)}
                          className="shrink-0 text-sm bg-primary text-primary-foreground px-4 py-2 rounded-xl flex items-center gap-1.5 hover:bg-primary/90 active:scale-95 transition-all"
                          style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
                        >
                          Захиалах <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
              );
            })()}
          </div>
        )}

        {tab === "history" && (
          <div className="space-y-4">
            <OrderHistory
              orders={orders}
              userId={userId}
              onTrack={(id) => { setMyOrderId(id); setOrderStep("tracking"); setAppTab("order"); }}
              onRepeat={repeatOrder}
              onNew={startNewOrder}
            />
          <button type="button" onClick={openQuickAdd} className="w-full min-h-11 flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors">
            <Plus className="w-4 h-4" /> Байнгын хүргэлтээ хурдан захиалга болгох
          </button>
          </div>
        )}

        {/* ── SETTINGS TAB ── */}
        {tab === "settings" && (
          <div className="space-y-4">
            <InstallButton variant="card" />
            <SettingsPage userId={userId} userName={userName} userPhone={userPhone} onLogout={onLogout} phoneVerified={phoneVerified} onPhoneChanged={onPhoneChanged} />
          </div>
        )}

        </motion.div>
       </AnimatePresence>
      </div>

      {/* Партнёр дэлгүүрийн бараа */}
      {shopPartner && (
        <PartnerShop
          partner={shopPartner}
          products={products.filter((pr) => pr.partnerId === shopPartner.id)}
          initial={basketPartnerId === shopPartner.id ? basket : []}
          onClose={() => setShopPartner(null)}
          onConfirm={confirmBasket}
        />
      )}

      {/* Quick order add/edit modal */}
      <AnimatePresence>
      {quickModal && (
        <motion.div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center" onClick={() => setQuickModal(false)}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <motion.div className="bg-card border border-border rounded-t-2xl w-full max-w-sm p-5 space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold" style={{ fontFamily: "var(--font-display)" }}>{editingId ? "Хурдан захиалга засах" : "Хурдан захиалга нэмэх"}</h3>
              <button onClick={() => setQuickModal(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>
            <p className="text-xs text-muted-foreground">Нэг удаа тохируулснаар дараа нь нэг товшилтоор захиална (жишээ: Карго авах, Тээш авах).</p>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Нэр</label>
              <input value={qLabel} onChange={(e) => setQLabel(e.target.value)} placeholder="Жишээ: Карго авах" className="w-full bg-secondary border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary/50" />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_EMOJIS.map((e) => (
                  <button key={e} onClick={() => setQEmoji(e)} className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg border transition-colors ${qEmoji === e ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}>{e}</button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground flex items-center gap-1.5"><span className="text-green-400">●</span> Авах хаяг</label>
              <input value={qFrom} onChange={(e) => setQFrom(e.target.value)} placeholder="Дүүрэг, хороо" className="w-full bg-secondary border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary/50" />
              <input value={qFromDetail} onChange={(e) => setQFromDetail(e.target.value)} placeholder="Гудамж, байр (заавал биш)" className="w-full bg-secondary border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary/50" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground flex items-center gap-1.5"><span className="text-primary">◆</span> Хүргэх хаяг</label>
              <input value={qTo} onChange={(e) => setQTo(e.target.value)} placeholder="Дүүрэг, хороо" className="w-full bg-secondary border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary/50" />
              <input value={qToDetail} onChange={(e) => setQToDetail(e.target.value)} placeholder="Гудамж, байр (заавал биш)" className="w-full bg-secondary border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary/50" />
              {savedAddresses.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {savedAddresses.map((a) => (
                    <button key={a.id} onClick={() => { setQTo(a.address); setQToDetail(a.detail); }} className="text-xs border border-border rounded-full px-2.5 py-1 hover:border-primary/40 transition-colors">{a.label}</button>
                  ))}
                </div>
              )}
            </div>

            <button onClick={handleSaveQuick} disabled={!qLabel.trim() || !qFrom.trim() || !qTo.trim()} className="w-full bg-primary text-primary-foreground py-3 rounded-xl disabled:opacity-40 hover:bg-primary/90 transition-colors" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>Хадгалах</button>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Quick order confirm modal */}
      <AnimatePresence>
      {confirmQO && (
        <motion.div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center px-6" onClick={() => setConfirmQO(null)}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <motion.div className="bg-card border border-border rounded-2xl w-full max-w-xs p-6 text-center" onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: "spring", damping: 25, stiffness: 300 }}>
            <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-2xl mx-auto mb-3">{confirmQO.emoji}</div>
            <p className="font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>{confirmQO.label}</p>
            <div className="text-xs text-muted-foreground space-y-0.5 mb-3 text-left bg-secondary/40 rounded-xl p-3">
              <p className="leading-relaxed"><span className="text-green-400">●</span> {confirmQO.fromAddress}{confirmQO.fromDetail ? `, ${confirmQO.fromDetail}` : ""}</p>
              <p className="leading-relaxed"><span className="text-primary">◆</span> {confirmQO.toAddress}{confirmQO.toDetail ? `, ${confirmQO.toDetail}` : ""}</p>
            </div>
            <p className="text-sm text-muted-foreground mb-5">Хурдан захиалга үүсгэхэд итгэлтэй байна уу?</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmQO(null)} className="flex-1 border border-border py-2.5 rounded-xl text-sm hover:bg-secondary/50 transition-colors">Болих</button>
              <button onClick={confirmPlaceQuick} className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-xl text-sm hover:bg-primary/90 transition-colors" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>Захиалах</button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {orderError && (
        <div
          role="alert"
          className="fixed z-[120] inset-x-4 top-[max(1rem,env(safe-area-inset-top))] mx-auto max-w-sm bg-card border border-destructive/40 rounded-2xl shadow-lg pl-4 pr-2 py-2 flex items-center gap-2"
        >
          <p className="flex-1 text-sm font-medium text-destructive">{orderError}</p>
          <button type="button" onClick={() => setOrderError(null)} aria-label="Хаах" className="shrink-0 w-11 h-11 flex items-center justify-center text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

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

      {/* Нээлт тун удахгүй */}
      <AnimatePresence>
        {soonOpen && (
          <motion.div
            className="fixed inset-0 z-[130] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setSoonOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-label={LAUNCH_TEXT}
              className="bg-card w-full max-w-sm rounded-t-2xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center"
              initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }}
              transition={{ type: "spring", damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
            >
              <img src="/logo-full.png" alt="" className="w-20 h-20 rounded-full mx-auto shadow-lg" />
              <p className="text-xl font-bold mt-4">{LAUNCH_TEXT}</p>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                Бид захиалга авахад бэлтгэж байна. Бүртгэл тань хадгалагдсан — нээгдмэгц энэ апп-аас шууд захиалж болно.
              </p>
              <button
                onClick={() => setSoonOpen(false)}
                className="mt-5 w-full bg-primary text-primary-foreground py-3.5 rounded-2xl font-bold"
              >
                Ойлголоо
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Захиалга цуцлах уу?"
        body="Цуцалсан захиалгыг сэргээх боломжгүй."
        cancelLabel="Үгүй"
        confirmLabel="Тийм, цуцлах"
        onConfirm={() => {
          if (!cancelTarget) return;
          onCancelOrder(cancelTarget);
          setMyOrderId(null);
          setOrderStep("form");
        }}
        onClose={() => setCancelTarget(null)}
      />

      {/* Доод цэс — голд нь үргэлж харагдах "Захиалах" */}
      <nav aria-label="Үндсэн цэс" className={`${ordering ? "hidden" : ""} md:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-xl border-t border-border pb-[env(safe-area-inset-bottom)]`}>
        <div className="max-w-[440px] mx-auto grid grid-cols-5 h-[4.75rem]">
          {([
            { key: "order" as AppTab, label: "Нүүр", icon: Home, badge: 0 },
            { key: "places" as AppTab, label: "Газрууд", icon: Store, badge: 0 },
            null,
            { key: "history" as AppTab, label: "Захиалгууд", icon: Clock, badge: activeCount },
            { key: "settings" as AppTab, label: "Профайл", icon: UserIcon, badge: 0 },
          ]).map((item) =>
            item === null ? (
              <div key="fab" className="flex flex-col items-center">
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={startNewOrder}
                  aria-label="Хүргэлт захиалах"
                  className="-mt-5 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/35 ring-4 ring-background flex items-center justify-center"
                >
                  <Plus className="w-7 h-7" strokeWidth={2.5} />
                </motion.button>
                <span className="text-xs font-semibold text-primary mt-1">Захиалах</span>
              </div>
            ) : (
              <button
                key={item.key}
                onClick={() => setAppTab(item.key)}
                className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${tab === item.key ? "text-primary" : "text-muted-foreground"}`}
              >
                <span className={`flex items-center justify-center w-14 h-8 rounded-full transition-colors ${tab === item.key ? "bg-primary/12" : ""}`}>
                  <item.icon className="w-[22px] h-[22px]" strokeWidth={tab === item.key ? 2.4 : 2} />
                </span>
                <span className={`text-xs ${tab === item.key ? "font-bold" : "font-medium"}`}>{item.label}</span>
                {item.badge > 0 && (
                  <span className="absolute top-1.5 left-1/2 ml-2 min-w-5 h-5 px-1 bg-primary rounded-full text-primary-foreground text-xs font-bold flex items-center justify-center ring-2 ring-card tabular">
                    {item.badge}
                  </span>
                )}
              </button>
            ),
          )}
        </div>
      </nav>

      {helpOpen && (
        <HelpModal
          title="Хэрхэн ашиглах вэ?"
          subtitle="Захиалга өгөх алхмууд"
          steps={CUSTOMER_HELP_STEPS}
          onClose={() => setHelpOpen(false)}
        />
      )}
    </div>
  );
}
