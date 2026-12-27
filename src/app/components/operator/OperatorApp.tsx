import { DeliveryTimer } from "../shared/PayBar";
import { VoicePlayer } from "../shared/VoiceNote";
import { StatStrip } from "../shared/StatStrip";
import { NotifyCard } from "../shared/NotifyCard";
import { distanceKm, isLatLng, routeUrl } from "../../lib/geo";
import { byAssignPriority, PRESENCE_LABEL } from "../../lib/courierPresence";
import { CourierMap, seenText, useCourierPresence } from "./CourierMap";
import { roadKm } from "../../lib/pricing";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { RoleHeader, HeaderIconButton } from "../shared/RoleHeader";
import { useState, Fragment } from "react";
import { Package, Truck, MapPin, Phone, User, ChevronDown, Bell, LogOut, CheckCircle, Clock, X, Sun, Moon, Trash2, Download } from "lucide-react";
import type { Order, OrderStatus, CourierUser } from "../shared/types";
import { Spinner } from "../shared/Spinner";
import { useUser } from "../shared/UserContext";
import { Logo } from "../shared/Logo";
import { PushToggle } from "../shared/PushToggle";
import { useFirstVisitHelp, HelpButton, HelpModal } from "../shared/HelpGuide";
import { serviceById, serviceLabel } from "../customer/services";
import { ExportModal } from "./ExportModal";
import { VEHICLE_ICON } from "../../lib/vehicles";

const OPERATOR_HELP_STEPS = [
  "\"Шинэ\" tab дээр ирсэн захиалгуудыг харна.",
  "Захиалгыг нээгээд хүргэлтийн үнийг тогтооно.",
  "Боломжтой хүргэгчийг сонгож томилно.",
  "Хэрэглэгч апп дээрээ үнийг баталгаажуулмагц захиалга \"Идэвхтэй\" болно.",
  "Хүргэгдсэний дараа захиалга автоматаар \"Хүргэгдсэн\" болж жагсаалтаас арилна.",
];

interface OperatorAppProps {
  orders: Order[];
  couriers: CourierUser[];
  operatorId: string;
  operatorName: string;
  onSetPrice: (orderId: string, price: number) => void | Promise<void>;
  onAssign: (orderId: string, courierId: string, price?: number) => void | Promise<void>;
  onMarkPaid: (orderId: string, method: string) => void | Promise<void>;
  onCancelOrder: (orderId: string) => void | Promise<void>;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onLogout: () => void;
  /** Мэдэгдэл асаах карт харуулах эсэх (role-оор үзэж байхад үгүй) */
  notify?: boolean;
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  шинэ:                   "Шинэ · үнэ тогтоох",
  "үнэ батлах":           "Үнэ батлах хүлээж",
  "төлбөр хүлээж байна":  "Төлбөр хүлээж",
  "жолооч хайж байна":    "Хүргэгч хуваарилах",
  томилогдсон:   "Томилогдсон",
  авсан:         "Ачаа авсан",
  хүргэгдсэн:   "Хүргэгдсэн",
  цуцлагдсан:   "Цуцлагдсан",
};

const STATUS_COLOR: Record<OrderStatus, string> = {
  шинэ:                   "bg-amber-500/20 text-amber-400 border-amber-500/30",
  "үнэ батлах":           "bg-orange-500/20 text-orange-400 border-orange-500/30",
  "төлбөр хүлээж байна":  "bg-violet-500/20 text-violet-400 border-violet-500/30",
  "жолооч хайж байна":    "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
  томилогдсон:   "bg-blue-500/20 text-blue-400 border-blue-500/30",
  авсан:         "bg-primary/20 text-primary border-primary/30",
  хүргэгдсэн:   "bg-green-500/20 text-green-400 border-green-500/30",
  цуцлагдсан:   "bg-red-500/20 text-red-400 border-red-500/30",
};


type FilterTab = "бүгд" | "шинэ" | "идэвхтэй" | "дууссан";

export function OperatorApp({ orders, couriers, operatorId, operatorName, onSetPrice, onAssign, onMarkPaid, onCancelOrder, onUpdateStatus, onLogout, notify = true }: OperatorAppProps) {
  const [filter, setFilter] = useState<FilterTab>("шинэ");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [priceInput, setPriceInput] = useState("5000");
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const { theme, toggleTheme } = useUser();
  const presence = useCourierPresence(couriers, orders);

  /** Томилох жагсаалт — ажилд гарсан, авах цэгт ойр нь эхэнд */
  function assignable(order: Order) {
    const pickup = order.fromLat != null && order.fromLng != null ? { lat: order.fromLat, lng: order.fromLng } : null;
    return couriers
      .filter((c) => c.verified !== false && presence.has(c.id))
      .map((c) => {
        const p = presence.get(c.id)!;
        return { c, p, status: p.status, km: pickup && p.loc && p.fresh && isLatLng(p.loc) ? distanceKm(pickup, p.loc) : null };
      })
      .sort(byAssignPriority);
  }
  const [helpOpen, setHelpOpen] = useFirstVisitHelp("operator");
  const [exportOpen, setExportOpen] = useState(false);

  const HIDDEN_KEY = "hvrgelt_op_hidden_cancelled";
  const [hiddenCancelled, setHiddenCancelled] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) || "[]")); }
    catch { return new Set(); }
  });

  function clearCancelled(list: Order[]) {
    const next = new Set(hiddenCancelled);
    list.forEach((o) => next.add(o.id));
    setHiddenCancelled(next);
    localStorage.setItem(HIDDEN_KEY, JSON.stringify([...next]));
  }

  const newCount = orders.filter((o) => o.status === "шинэ").length;
  const waitingCourierCount = orders.filter((o) => o.status === "жолооч хайж байна").length;
  const activeCount = orders.filter((o) => ["томилогдсон", "авсан", "үнэ батлах", "төлбөр хүлээж байна", "жолооч хайж байна"].includes(o.status)).length;
  const doneCount = orders.filter((o) => o.status === "хүргэгдсэн").length;

  const filtered = orders.filter((o) => {
    if (filter === "шинэ") return ["шинэ", "үнэ батлах", "төлбөр хүлээж байна", "жолооч хайж байна"].includes(o.status);
    if (filter === "идэвхтэй") return ["томилогдсон", "авсан"].includes(o.status);
    if (filter === "дууссан") return o.status === "хүргэгдсэн" || (o.status === "цуцлагдсан" && !hiddenCancelled.has(o.id));
    return true;
  });

  const deliveredOrders = filter === "дууссан" ? filtered.filter((o) => o.status === "хүргэгдсэн") : [];
  const cancelledOrders = filter === "дууссан" ? filtered.filter((o) => o.status === "цуцлагдсан") : [];

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col" style={{ fontFamily: "var(--font-body)" }}>
      <RoleHeader
        title={operatorName}
        subtitle="Оператор"
        width="2xl"
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogout={onLogout}
      >
        <HeaderIconButton onClick={() => setExportOpen(true)} label="Захиалгын тайлан татах">
          <Download className="w-[18px] h-[18px]" />
        </HeaderIconButton>
        <HelpButton onClick={() => setHelpOpen(true)} />
        <PushToggle role="operator" userId={operatorId} />
      </RoleHeader>

      <div className="max-w-2xl mx-auto w-full px-4 py-4 space-y-4">
        {notify && <NotifyCard role="operator" userId={operatorId} />}

        {/* Stats */}
        <StatStrip
          stats={[
            { label: "Шинэ", value: newCount, highlight: newCount > 0 },
            { label: "Хүргэгч хайж буй", value: waitingCourierCount, highlight: waitingCourierCount > 0 },
            { label: "Идэвхтэй", value: activeCount },
            { label: "Хүргэгдсэн", value: doneCount },
          ]}
        />

        {/* Хүргэгчдийн төлөв, сүүлийн байршил */}
        <CourierMap couriers={couriers} orders={orders} presence={presence} />

        {/* Filter tabs */}
        <div className="flex gap-1 bg-secondary/50 p-1 rounded-xl">
          {(["бүгд", "шинэ", "идэвхтэй", "дууссан"] as FilterTab[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 min-h-10 rounded-xl text-sm first-letter:uppercase transition-colors relative ${filter === f ? "bg-card text-foreground border border-border" : "text-muted-foreground"}`}
            >
              {f}
              {f === "шинэ" && newCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-primary rounded-full text-primary-foreground text-xs font-bold flex items-center justify-center">
                  {newCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Orders */}
        <div>
          {filtered.length === 0 && (
            <div className="text-center py-10 text-muted-foreground">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Захиалга байхгүй</p>
            </div>
          )}

          {(filter === "дууссан"
            ? [...deliveredOrders, ...cancelledOrders]
            : filtered
          ).map((order, idx, arr) => {
            const expanded = expandedId === order.id;
            const needsPrice = order.status === "шинэ";
            const waitingPayment = order.status === "төлбөр хүлээж байна";
            const needsCourier = order.status === "жолооч хайж байна";
            const prevStatus = idx > 0 ? arr[idx - 1].status : null;
            const showDeliveredHeader = filter === "дууссан" && order.status === "хүргэгдсэн" && prevStatus !== "хүргэгдсэн";
            const showCancelledHeader = filter === "дууссан" && order.status === "цуцлагдсан" && prevStatus !== "цуцлагдсан";

            return (
              <Fragment key={order.id}>
                {showDeliveredHeader && (
                  <p className="text-xs text-green-400 font-medium pt-1 px-0.5">✓ Хүргэгдсэн ({deliveredOrders.length})</p>
                )}
                {showCancelledHeader && (
                  <div className="flex items-center justify-between pt-2 pb-0.5 px-0.5">
                    <p className="text-xs text-red-400 font-medium">✕ Цуцлагдсан ({cancelledOrders.length})</p>
                    <button
                      onClick={() => clearCancelled(cancelledOrders)}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Цэвэрлэх
                    </button>
                  </div>
                )}
              <div className={expanded ? "bg-card border border-border rounded-2xl overflow-hidden my-2" : "border-b border-border"}>
                {/* Row */}
                <button
                  className={`w-full flex items-center gap-3 py-3.5 text-left hover:bg-secondary/40 transition-colors ${expanded ? "px-4" : "px-1"}`}
                  onClick={() => {
                    const opening = !expanded;
                    setExpandedId(opening ? order.id : null);
                    if (opening) setPriceInput(String(order.price > 0 ? order.price : 5000));
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-muted-foreground">#{order.id}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full border ${STATUS_COLOR[order.status]}`}>
                        {STATUS_LABEL[order.status]}
                      </span>
                    </div>
                    <p className="text-sm font-semibold leading-snug">{order.toAddress}</p>
                    <p className="text-xs font-normal text-muted-foreground leading-snug mt-0.5">Авах: {order.fromAddress}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {order.price > 0
                      ? <p className="text-sm font-bold text-primary">₮{order.price.toLocaleString()}</p>
                      : <p className="text-xs text-amber-400">Үнэ?</p>}
                    <p className="text-xs text-muted-foreground">{order.createdAt}</p>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${expanded ? "rotate-180" : ""}`} />
                </button>

                {expanded && (
                  <div className="border-t border-border px-4 py-4 space-y-4">
                    {/* Full addresses */}
                    <div className="space-y-2">
                      <div className="flex gap-2 items-start text-sm">
                        <div className="w-2 h-2 rounded-full bg-green-400 mt-1.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground">Авах хаяг</p>
                          <p className="text-foreground">{order.fromAddress}</p>
                          {order.fromDetail && order.fromDetail !== order.fromAddress && (
                            <p className="text-xs text-muted-foreground">{order.fromDetail}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 items-start text-sm">
                        <MapPin className="w-3.5 h-3.5 text-[var(--logo)] mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground">Хүргэх хаяг</p>
                          <p className="text-foreground">{order.toAddress}</p>
                          {order.toDetail && order.toDetail !== order.toAddress && (
                            <p className="text-xs text-muted-foreground">{order.toDetail}</p>
                          )}
                        </div>
                      </div>
                      {/* Газрын зураг дээр заасан цэг — Google Maps-д зам харуулна */}
                      {(order.fromLat != null || order.toLat != null) && (
                        <a
                          href={routeUrl(
                            order.fromLat != null ? { lat: order.fromLat, lng: order.fromLng! } : null,
                            order.toLat != null ? { lat: order.toLat, lng: order.toLng! } : null,
                            order.fromDetail || order.fromAddress,
                            order.toDetail || order.toAddress,
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          Газрын зураг дээр заасан цэг харах
                          {order.fromLat != null && order.toLat != null && (
                            <span className="text-muted-foreground font-normal tabular">
                              · ≈ {roadKm({ lat: order.fromLat, lng: order.fromLng! }, { lat: order.toLat, lng: order.toLng! }).toFixed(1)} км
                            </span>
                          )}
                        </a>
                      )}
                      <VoicePlayer url={order.fromVoiceUrl} label="Авах хаягийн дуут мессеж" />
                      <VoicePlayer url={order.toVoiceUrl} label="Хүргэх хаягийн дуут мессеж" />
                      {order.searchingSince && ["жолооч хайж байна", "томилогдсон", "авсан"].includes(order.status) && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> Төлснөөс хойш <span className="font-bold text-foreground"><DeliveryTimer since={order.searchingSince} /></span>
                        </p>
                      )}
                      {serviceById(order.serviceId) && (
                        <div className="flex gap-2 items-center text-xs flex-wrap">
                          <span className="leading-none">{serviceById(order.serviceId)!.emoji}</span>
                          <span className="text-primary font-medium">{serviceLabel(order.serviceId, order.subServiceId)}</span>
                        </div>
                      )}
                      {(order.cargoPhotoUrl || order.weightKg != null || order.fragile || order.urgent || order.handToHand) && (
                        <div className="flex gap-2.5 items-center">
                          {order.cargoPhotoUrl && (
                            <a href={order.cargoPhotoUrl} target="_blank" rel="noreferrer" className="shrink-0">
                              <img src={order.cargoPhotoUrl} alt="Ачаа" className="w-14 h-14 rounded-lg object-cover border border-border" />
                            </a>
                          )}
                          <div className="flex flex-wrap gap-1.5">
                            {order.weightKg != null && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-secondary border border-border">{order.weightKg} кг хүртэл</span>
                            )}
                            {order.handToHand && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-400">Гараас гарт</span>
                            )}
                            {order.fragile && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400">Хэврэг</span>
                            )}
                            {order.urgent && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-400">Яаралтай</span>
                            )}
                          </div>
                        </div>
                      )}
                      {order.packageNote && order.packageNote !== "Тэмдэглэлгүй" && (
                        <div className="flex gap-2 items-center text-xs text-muted-foreground">
                          <Package className="w-3.5 h-3.5 shrink-0" />
                          {order.packageNote}
                        </div>
                      )}
                    </div>

                    {/* Customer */}
                    <div className="flex items-center justify-between bg-secondary/50 rounded-xl p-3">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="text-xs text-muted-foreground">Захиалагч</p>
                          <p className="text-sm font-medium">{order.customerName}</p>
                        </div>
                      </div>
                      <a href={`tel:${order.customerPhone}`} className="flex items-center gap-1 text-xs border border-border px-2.5 py-1.5 rounded-lg hover:text-primary hover:border-primary/50 transition-colors">
                        <Phone className="w-3.5 h-3.5" /> {order.customerPhone}
                      </a>
                    </div>

                    {/* Assigned courier */}
                    {order.courierName && (
                      <div className="flex items-center justify-between bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-blue-400" />
                          <div>
                            <p className="text-xs text-muted-foreground">Хүргэгч</p>
                            <p className="text-sm font-medium">{order.courierName}</p>
                            {order.courierPhone && (
                              <p className="text-xs text-muted-foreground font-mono">{order.courierPhone}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          {order.courierPhone && (
                            <a href={`tel:${order.courierPhone}`} className="flex items-center gap-1 text-xs border border-border px-2 py-1 rounded-lg hover:text-primary hover:border-primary/50 transition-colors">
                              <Phone className="w-3 h-3" /> Залгах
                            </a>
                          )}
                          {order.eta && <p className="text-xs font-mono text-primary">~{order.eta}</p>}
                          {order.pickedUpAt && <p className="text-xs text-muted-foreground">авсан {order.pickedUpAt}</p>}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    {needsPrice && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1.5">
                          Үйлчлүүлэгчтэй холбогдож ярилцсаны дараа хүргэлтийн үнийг оруулна (доод тал нь 5,000₮)
                        </p>
                        <div className="flex items-center gap-1.5 bg-secondary border border-border rounded-xl px-3 py-2.5 mb-3">
                          <span className="text-sm text-muted-foreground">₮</span>
                          <input
                            type="number"
                            min={5000}
                            step={500}
                            value={priceInput}
                            onChange={(e) => setPriceInput(e.target.value)}
                            className="flex-1 bg-transparent text-sm font-mono focus:outline-none"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setCancelId(order.id)}
                            className="px-4 border border-destructive/50 text-destructive rounded-xl text-sm hover:bg-destructive/10 transition-colors"
                          >
                            Цуцлах
                          </button>
                          <button
                            disabled={assigningId === order.id}
                            onClick={async () => {
                              setAssigningId(order.id);
                              try {
                                await onSetPrice(order.id, Math.max(5000, parseInt(priceInput, 10) || 5000));
                                setExpandedId(null);
                              } finally {
                                setAssigningId(null);
                              }
                            }}
                            className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-xl text-sm hover:bg-primary/90 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                            style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
                          >
                            {assigningId === order.id ? <Spinner className="w-4 h-4" /> : <>Үнэ илгээх <CheckCircle className="w-4 h-4" /></>}
                          </button>
                        </div>
                      </div>
                    )}

                    {order.status === "үнэ батлах" && (
                      <div className="flex items-center gap-2 bg-orange-500/10 border border-orange-500/25 text-orange-400 py-2.5 px-3 rounded-xl text-xs">
                        <Clock className="w-4 h-4 shrink-0" />
                        Үйлчлүүлэгч ₮{order.price.toLocaleString()} үнийг батлахыг хүлээж байна
                      </div>
                    )}

                    {waitingPayment && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 bg-violet-500/10 border border-violet-500/25 text-violet-300 py-2.5 px-3 rounded-xl text-xs">
                          <Clock className="w-4 h-4 shrink-0" />
                          ₮{order.price.toLocaleString()} төлбөр хүлээгдэж байна
                        </div>
                        <button
                          disabled={assigningId === order.id}
                          onClick={async () => {
                            setAssigningId(order.id);
                            try {
                              await onMarkPaid(order.id, "гар аргаар");
                            } finally {
                              setAssigningId(null);
                            }
                          }}
                          className="w-full bg-violet-500 text-white py-2.5 rounded-xl text-sm hover:bg-violet-500/90 transition-colors disabled:opacity-60"
                          style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}
                        >
                          Төлбөр орсныг баталгаажуулах
                        </button>
                      </div>
                    )}

                    {needsCourier && (
                      <div>
                        <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/25 text-green-400 py-2 px-3 rounded-xl text-xs mb-3">
                          <CheckCircle className="w-4 h-4 shrink-0" />
                          Төлбөр төлөгдсөн {order.paidAt ? `· ${order.paidAt}` : ""}
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">Хүргэгч томилох</p>
                        {couriers.filter((c) => c.verified !== false).length === 0 ? (
                          <p className="text-xs text-center text-muted-foreground py-2 border border-border rounded-xl">
                            Баталгаажсан хүргэгч байхгүй байна
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {assignable(order).map(({ c, p, km }) => (
                                <button
                                  key={c.id}
                                  disabled={assigningId === order.id}
                                  onClick={async () => {
                                    setAssigningId(order.id);
                                    try {
                                      await onAssign(order.id, c.id);
                                      setExpandedId(null);
                                    } finally {
                                      setAssigningId(null);
                                    }
                                  }}
                                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl transition-colors disabled:opacity-60 ${p.status === "working" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-card border border-border hover:border-primary/50"}`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-lg">{VEHICLE_ICON[c.vehicle]}</span>
                                    <div className="text-left">
                                      <p className="text-sm font-medium">{c.name}</p>
                                      <p className="text-xs opacity-80">{PRESENCE_LABEL[p.status]}{km != null ? ` · авах цэгээс ${km.toFixed(1)} км` : ""} · {p.loc ? `байршил ${seenText(p)}` : seenText(p)}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {assigningId === order.id ? <Spinner className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                                  </div>
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {order.status === "хүргэгдсэн" && (
                      <div className="flex items-center justify-center gap-2 bg-green-500/10 border border-green-500/20 text-green-400 py-2.5 rounded-xl text-sm">
                        <CheckCircle className="w-4 h-4" />
                        Амжилттай хүргэгдлээ · {order.deliveredAt}
                      </div>
                    )}
                  </div>
                )}
              </div>
              </Fragment>
            );
          })}
        </div>
      </div>

      {exportOpen && <ExportModal orders={orders} onClose={() => setExportOpen(false)} />}

      {helpOpen && (
        <HelpModal
          title="Хэрхэн ашиглах вэ?"
          subtitle="Захиалга удирдах алхмууд"
          steps={OPERATOR_HELP_STEPS}
          onClose={() => setHelpOpen(false)}
        />
      )}
      <ConfirmDialog
        open={cancelId !== null}
        title="Захиалга цуцлах уу?"
        body={cancelId ? `#${cancelId} захиалга цуцлагдаж, үйлчлүүлэгчид мэдэгдэнэ.` : undefined}
        confirmLabel="Тийм, цуцлах"
        onConfirm={() => { if (cancelId) void onCancelOrder(cancelId); }}
        onClose={() => setCancelId(null)}
      />
    </div>
  );
}
