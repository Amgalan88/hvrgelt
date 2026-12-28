import { useState, useEffect, useRef } from "react";
import { IdCard, Package, Phone, Star, Wallet } from "lucide-react";
import type { Order, CourierUser, CourierDocs } from "../shared/types";
import type { CourierAccount } from "../shared/store";
import { TabBar } from "../shared/Bars";
import { useFirstVisitHelp, HelpModal } from "../shared/HelpGuide";
import { MenuRow } from "../shared/Menu";
import { OrderCard, OrderNotice, OrderRow, quietBtn, softBtn, titleCls } from "../shared/OrderCard";
import { PushRow } from "../shared/PushToggle";
import { RoleHeader } from "../shared/RoleHeader";
import { useUser } from "../shared/UserContext";
import { PhoneManage } from "../auth/PhoneVerify";
import { alertNewOrder } from "../../lib/alert";
import { PHONES } from "../../lib/contact";
import { offerFor, type DispatchCourier } from "../../lib/dispatch";
import { watchAllCourierLocations, type CourierLocation } from "../../lib/geo";
import { notifyCourierDocsReady } from "../../lib/push";
import { missingDocs } from "../../lib/vehicles";
import { CourierDocsForm } from "./CourierDocsForm";
import { CourierIdle } from "./CourierIdle";
import { CourierIncome } from "./CourierIncome";
import { CourierJob } from "./CourierJob";
import { CourierStart } from "./CourierStart";
import { OfferCards, type Offer } from "./OfferCards";
import { courierIncome } from "./income";
import { useLocationSharing } from "./useLocationSharing";

const COURIER_HELP_STEPS = [
  "«Ажилд гарах» дарж, байршлаа илгээхийг зөвшөөрнө.",
  "Ойр захиалга гармагц утас дуугарч санал ирнэ. Эхэлж «Авах» дарсан хүргэгч авна.",
  "«Зам заах» дарж авах цэг рүү очоод «Ачаа авлаа» дарна.",
  "Хүргэх хаягт хүлээлгэж өгөөд «Хүргэсэн» дарна. Орлого тань «Орлого» хэсэгт нэмэгдэнэ.",
  "Завгүй болбол «Амрах» дарна. Санал ирэхээ болино.",
];

interface CourierAppProps {
  orders: Order[];
  courierId: string;
  courierName: string;
  courierInfo?: CourierUser;
  account?: CourierAccount;
  onSaveDocs: (docs: CourierDocs) => Promise<void>;
  onPickup: (orderId: string) => void;
  onDeliver: (orderId: string) => void;
  onLogout: () => void;
  /** Байршлаа илгээх эсэх — супер админ role-оор үзэж байхад өөрийнхөө байршлыг илгээхгүй */
  shareLocation?: boolean;
  /** Бүх хүргэгч — "хамгийн ойр 4"-ийг тооцоход */
  courierAccounts: CourierAccount[];
  /** Санал дээр "Авах" — true бол амжилттай авсан */
  onClaim: (orderId: string) => Promise<boolean>;
  /** Ажилд гарах / амрах */
  onSetOnline: (online: boolean) => Promise<void>;
  phoneVerified?: boolean | null;
  onPhoneChanged?: (phone: string) => void;
  phoneUnverified?: boolean;
  onRequestVerify?: () => void;
}


export function CourierApp({ orders, courierId, courierName, courierInfo, account, onSaveDocs, onPickup, onDeliver, onLogout, shareLocation = true, courierAccounts, onClaim, onSetOnline, phoneVerified = null, onPhoneChanged, phoneUnverified = false, onRequestVerify }: CourierAppProps) {
  const [tab, setTab] = useState<"work" | "income" | "docs">("work");
  /** Олон хүргэлттэй үед нээсэн нь */
  const [openId, setOpenId] = useState<string | null>(null);
  /** Сая дуусгасан хүргэлтийн орлого */
  const [finished, setFinished] = useState<number | null>(null);
  const { theme, toggleTheme } = useUser();
  // Заавар баталгаажсаны дараа л автоматаар нээгдэнэ
  const [helpOpen, setHelpOpen] = useFirstVisitHelp("courier", !!account?.verified);

  const myOrders = orders.filter((o) => o.courierId === courierId);
  const activeOrders = myOrders.filter((o) => o.status === "томилогдсон" || o.status === "авсан");
  const doneOrders = myOrders.filter((o) => o.status === "хүргэгдсэн");

  // Ажилд гарсан эсвэл идэвхтэй захиалгатай үед байршлаа илгээнэ
  const online = account?.available ?? false;
  const canWork = !!account?.verified && !!account?.active;
  const sharing = useLocationSharing(courierId, shareLocation && (online || activeOrders.length > 0));
  const [toggling, setToggling] = useState(false);

  // ── Хамгийн ойрын хүргэгчдэд санал ──
  const searching = orders.filter((o) => o.status === "жолооч хайж байна" && !o.courierId);
  const [locs, setLocs] = useState<Map<string, CourierLocation>>(new Map());
  useEffect(() => {
    if (!online || searching.length === 0) return;
    return watchAllCourierLocations(setLocs);
  }, [online, searching.length > 0]);
  // 2 минутын давалгааг шинэчлэхийн тулд 20 сек тутам дахин тооцно
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (searching.length === 0) return;
    const t = setInterval(() => setTick((n) => n + 1), 20_000);
    return () => clearInterval(t);
  }, [searching.length]);
  void tick;
  const dispatchCouriers: DispatchCourier[] = courierAccounts.map((c) => {
    const l = locs.get(c.id);
    return { id: c.id, available: c.available, active: c.active, verified: c.verified, vehicle: c.vehicle, pos: l ? { lat: l.lat, lng: l.lng } : undefined, locAt: l?.updatedAt };
  });
  const offers: Offer[] =
    online && canWork && !phoneUnverified && activeOrders.length === 0
      ? searching.flatMap((o) => {
          const pickup = o.fromLat != null && o.fromLng != null ? { lat: o.fromLat, lng: o.fromLng } : null;
          const hit = offerFor(courierId, { pickup, searchingSince: o.searchingSince, tripKm: o.distance }, dispatchCouriers);
          return hit ? [{ order: o, kmToPickup: hit.km }] : [];
        })
      : [];

  // Шинэ санал ирэхэд дуут дохио
  const seenOffers = useRef<Set<string>>(new Set());
  useEffect(() => {
    const fresh = offers.some((o) => !seenOffers.current.has(o.order.id));
    offers.forEach((o) => seenOffers.current.add(o.order.id));
    if (fresh) alertNewOrder();
  }, [offers.map((o) => o.order.id).join(",")]);

  async function toggleOnline() {
    if (phoneUnverified && !online) {
      onRequestVerify?.();
      return;
    }
    setToggling(true);
    setFinished(null);
    try {
      await onSetOnline(!online);
      markStarted();
    } finally {
      setToggling(false);
    }
  }

  // "Өнөөдөр" — delivered_at нь зөвхөн цаг (HH:MM) хадгалдаг тул өдрийг
  // захиалга үүссэн огноогоор (inserted_at) тогтооно. Өмнө нь бүх цаг
  // үеийн хүргэлтийг "өнөөдрийн орлого" гэж харуулдаг байв.
  const todayKey = new Date().toDateString();
  const todayDone = doneOrders.filter((o) => !!o.insertedAt && new Date(o.insertedAt).toDateString() === todayKey);
  const todayIncome = todayDone.reduce((sum, o) => sum + courierIncome(o.price), 0);

  const docs: CourierDocs = {
    photoUrl: account?.photoUrl,
    licensePhotoUrl: account?.licensePhotoUrl,
    licenseNo: account?.licenseNo,
    licenseClass: account?.licenseClass,
    licenseExpiry: account?.licenseExpiry,
    carPhotoUrl: account?.carPhotoUrl,
    plate: account?.plate,
    verified: account?.verified ?? false,
  };
  const missing = missingDocs(account?.vehicle, docs);
  const docsMissing = missing.length > 0;

  // Баримт дутуугаас бүрэн болох мөчид админд мэдэгдэнэ (апп нээх бүрт биш)
  const readyForReview = !!account && !account.verified && !docsMissing;
  const wasReady = useRef<boolean | null>(null);
  useEffect(() => {
    if (!account) return;
    if (wasReady.current === false && readyForReview && shareLocation) notifyCourierDocsReady(courierId);
    wasReady.current = readyForReview;
  }, [account, readyForReview, courierId, shareLocation]);

  // Шинээр бүртгүүлсэн хүргэгч шууд баримтын хуудсанд орно
  const routedToDocs = useRef(false);
  useEffect(() => {
    if (!account || routedToDocs.current) return;
    routedToDocs.current = true;
    if (!account.verified && docsMissing) setTab("docs");
  }, [account, docsMissing]);

  // ── Захиалгыг хүлээн авах ──
  // Үйлчлүүлэгчийн утасны дугаар зөвхөн захиалгыг хүлээн авсны дараа
  // харагдана — ингэснээр системээс гадуур шууд тохирох эрсдэл буурна.
  const ACCEPTED_KEY = "hvrgelt_courier_accepted";
  const [accepted, setAccepted] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(ACCEPTED_KEY) || "[]")); }
    catch { return new Set(); }
  });

  function acceptOrder(orderId: string) {
    const next = new Set(accepted);
    next.add(orderId);
    setAccepted(next);
    localStorage.setItem(ACCEPTED_KEY, JSON.stringify([...next]));
  }

  // ── Шинэ захиалга ирэхэд дуут дохио + чичиргээ ──
  const knownIds = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set(activeOrders.map((o) => o.id));
    if (knownIds.current === null) {
      knownIds.current = ids; // эхний ачаалалт — дохио өгөхгүй
      return;
    }
    const fresh = [...ids].some((id) => !knownIds.current!.has(id));
    knownIds.current = ids;
    if (fresh) alertNewOrder();
  }, [activeOrders]);

  // Баталгаажсанаас хойш анх удаа ажилд гарах хүртэл баяр хүргэнэ
  const STARTED_KEY = "hvrgelt_courier_verified_seen_" + courierId;
  const [started, setStarted] = useState(() => {
    try { return !!localStorage.getItem(STARTED_KEY); } catch { return true; }
  });
  function markStarted() {
    try { localStorage.setItem(STARTED_KEY, "1"); } catch { /* хадгалах боломжгүй */ }
    setStarted(true);
  }

  // Ачаа нь гарт байгаа хүргэлт эхэнд. Хүргэгч өөрөө сольж нээж болно
  const job = activeOrders.find((o) => o.id === openId) ?? activeOrders.find((o) => o.status === "авсан") ?? activeOrders[0];
  const location = shareLocation ? sharing : null;

  function open(next: typeof tab) {
    setTab(next);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <RoleHeader
        title={courierName}
        subtitle={
          <span className="inline-flex items-center gap-1">
            {["Хүргэгч", courierInfo?.vehicle].filter(Boolean).join(" · ")}
            {!!courierInfo?.rating && <> · <Star aria-hidden className="w-3 h-3 fill-current" /> {courierInfo.rating}</>}
          </span>
        }
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogout={onLogout}
        onHelp={() => setHelpOpen(true)}
      >
        <PushRow role="courier" userId={courierId} sub="Шинэ захиалга гарах бүрд" />
      </RoleHeader>

      <main className={`max-w-[440px] mx-auto px-6 pt-2 space-y-[9px] ${tab === "income" ? "pb-[calc(7rem+env(safe-area-inset-bottom))]" : "pb-[calc(14rem+env(safe-area-inset-bottom))]"}`}>
        {tab === "work" && phoneUnverified && job && (
          <OrderCard>
            <OrderRow label="Утас баталгаажаагүй" sub="Явж буй хүргэлтээ дуусгана. Шинийг авахад хэрэгтэй." action={<button type="button" onClick={() => onRequestVerify?.()} className={softBtn}>Баталгаажуулах</button>}>
              {courierInfo?.phone ?? ""}
            </OrderRow>
          </OrderCard>
        )}

        {tab === "work" && (job ? (
          <CourierJob
            key={job.id}
            order={job}
            others={activeOrders.filter((o) => o.id !== job.id)}
            onOpen={(id) => { setOpenId(id); window.scrollTo({ top: 0 }); }}
            accepted={accepted.has(job.id) || job.status === "авсан"}
            onAccept={() => acceptOrder(job.id)}
            onPickup={() => onPickup(job.id)}
            onDeliver={() => { setFinished(courierIncome(job.price)); setOpenId(null); onDeliver(job.id); window.scrollTo({ top: 0 }); }}
            sharing={location}
          />
        ) : !account ? null : !account.verified ? (
          <CourierStart vehicle={account.vehicle} missing={missing} onOpenDocs={() => open("docs")} />
        ) : !account.active ? (
          <>
            <h1 className={`${titleCls} pb-0.5`}>Таны эрх түр хаалттай</h1>
            <OrderCard>
              <OrderNotice>Захиалгын санал ирэхгүй. Шалтгааныг админаас лавлана уу.</OrderNotice>
              <MenuRow icon={Phone} label={<span className="tabular">{PHONES[0].label}</span>} sub="Админ руу залгах" href={`tel:${PHONES[0].tel}`} />
            </OrderCard>
          </>
        ) : (
          <>
            <OfferCards
              offers={offers}
              onClaim={async (id) => {
                if (phoneUnverified) { onRequestVerify?.(); return false; }
                const ok = await onClaim(id);
                // Санал авсан нь хүлээн авсан гэсэн үг — "Хүлээн авах"-ыг дахин дарахгүй
                if (ok) acceptOrder(id);
                return ok;
              }}
            />
            {offers.length > 0 ? (
              <button type="button" onClick={() => void toggleOnline()} disabled={toggling} className={quietBtn}>Одоо амрах</button>
            ) : (
              <CourierIdle
                online={online}
                firstTime={!started}
                finished={finished}
                toggling={toggling}
                onToggle={() => void toggleOnline()}
                unverifiedPhone={phoneUnverified}
                onVerifyPhone={() => onRequestVerify?.()}
                sharing={location}
                notifyId={shareLocation ? courierId : null}
                todayCount={todayDone.length}
                todayIncome={todayIncome}
              />
            )}
          </>
        ))}

        {tab === "income" && <CourierIncome orders={doneOrders} todayCount={todayDone.length} todayIncome={todayIncome} />}

        {tab === "docs" && (
          <>
            <CourierDocsForm key={account?.vehicle} docs={docs} vehicle={account?.vehicle} onSave={onSaveDocs} />
            <div className="pt-2">
              <OrderCard><PhoneManage phone={courierInfo?.phone ?? ""} verified={phoneVerified} onChanged={onPhoneChanged} /></OrderCard>
            </div>
            <p className="px-1 text-[12px] leading-[17px] text-muted-foreground">
              Цээж зураг, хэрэгслийн мэдээлэл захиалагчид харагдана. Захиалгыг зөвхөн апп-аар гүйцэтгэнэ: гаднуур тохирвол даатгал, үнэлгээ, урамшуулалд хамрагдахгүй.
            </p>
          </>
        )}
      </main>

      <TabBar
        value={tab}
        onChange={open}
        items={[
          { key: "work", label: "Ажил", icon: Package, badge: activeOrders.length || offers.length },
          { key: "income", label: "Орлого", icon: Wallet },
          { key: "docs", label: "Баримт", icon: IdCard, badge: account && !account.verified ? missing.length : 0 },
        ]}
      />

      <HelpModal open={helpOpen} title="Хэрхэн ажиллах вэ?" steps={COURIER_HELP_STEPS} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
