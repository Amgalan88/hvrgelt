import { UndoProvider } from "./components/shared/Undo";
import { lazy, Suspense, useState, useEffect } from "react";
import type { UserRole } from "./components/shared/types";
import { useStore } from "./components/shared/store";
import { UserProvider, useUser } from "./components/shared/UserContext";
import { LoginPage } from "./components/auth/LoginPage";
import { CustomerApp } from "./components/customer/CustomerApp";
import { OperatorApp } from "./components/operator/OperatorApp";
import { CourierApp } from "./components/courier/CourierApp";
import { SuperadminApp } from "./components/superadmin/SuperadminApp";
import { PartnerApp } from "./components/partner/PartnerApp";
import { RoleSwitcher, ViewAsBar } from "./components/superadmin/RoleSwitcher";
import { PinPad } from "./components/shared/PinPad";
import { PatternLock } from "./components/shared/PatternLock";
import { LoadingScreen } from "./components/shared/Spinner";
import { LogOut } from "lucide-react";
import { Logo } from "./components/shared/Logo";
import { InstallPrompt } from "./components/shared/InstallPrompt";
import { authLogin, applySession, signOutSession } from "./lib/authApi";
import { loadPhoneGate, type PhoneGateState } from "./lib/phoneStatus";
import { PhoneGate } from "./components/auth/PhoneVerify";
import { ACTIVE_STATUSES } from "./components/shared/types";
import { supabase } from "./lib/supabase";
import { Landing, type LegalKey } from "./components/landing/Landing";
import { LegalPage } from "./components/landing/LegalPage";
import { motion, AnimatePresence } from "motion/react";

interface Session {
  role: UserRole;
  id: string;
  name: string;
  phone: string;
  /** Супер админ энэ role-оор үзэж байна — PIN асуухгүй */
  viaAdmin?: boolean;
  /** false = SMS баталгаажаагүй. undefined = хараахан шалгаагүй */
  phoneVerified?: boolean;
}

const SESSION_KEY = "hvrgelt_session";

const LEGAL_PATH: Record<string, LegalKey> = {
  terms: "terms",
  privacy: "privacy",
  about: "about",
  contact: "contact",
};

/** /terms, /privacy гэх мэт шууд хаяг — SPA rewrite-ийн дараа энэ хуудсыг нээнэ */
function legalFromLocation(): LegalKey | null {
  if (typeof window === "undefined") return null;
  const seg = window.location.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (seg.length !== 1) return null;
  return LEGAL_PATH[seg[0]] ?? null;
}
/** Role-оор үзэж байхад супер админы анхны session-ыг хадгалах түлхүүр */
const ADMIN_RETURN_KEY = "hvrgelt_admin_return";

function Inner() {
  const [session, setSession] = useState<Session | null>(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      return saved ? (JSON.parse(saved) as Session) : null;
    } catch {
      return null;
    }
  });
  // Нэвтэрсэн хэрэглэгч апп нээх бүрт нүүр хуудсаар дамжихгүй
  const [landingDone, setLandingDone] = useState(() => session !== null);
  const [loginMode, setLoginMode] = useState<"customer" | "courier">("customer");
  const [legalPage, setLegalPage] = useState<LegalKey | null>(legalFromLocation);
  const [pinVerified, setPinVerified] = useState(false);
  const [pinError, setPinError] = useState("");
  const [myOrderId, setMyOrderId] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  // Супер админ бусад role-оор үзэх — буцаж орох session-оо хадгална
  const [adminReturn, setAdminReturn] = useState<Session | null>(() => {
    try {
      const saved = localStorage.getItem(ADMIN_RETURN_KEY);
      return saved ? (JSON.parse(saved) as Session) : null;
    } catch {
      return null;
    }
  });
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const store = useStore();
  const { pin, pattern, loadCustomer, clearCustomer } = useUser();
  const hasLock = !!(pin || pattern);

  // Сэргээсэн үйлчлүүлэгчийн PIN/pattern серверээс ирэх хүртэл апп-ыг
  // харуулахгүй. Өмнө нь татагдах хооронд апп түгжээгүй харагддаг,
  // сүлжээний алдаа гарвал түгжээ огт идэвхждэггүй байв.
  const needsLockCheck = (s: Session | null) => s?.role === "customer" && !s.viaAdmin;
  const needsPhone = (s: Session | null) => !!s && !s.viaAdmin && (s.role === "customer" || s.role === "courier");
  const [phoneTry, setPhoneTry] = useState(0);
  const [verifySheet, setVerifySheet] = useState(false);
  const [phoneGate, setPhoneGate] = useState<PhoneGateState>(() => {
    if (!session || session.viaAdmin || (session.role !== "customer" && session.role !== "courier")) return "ok";
    if (session.phoneVerified === true) return "ok";
    if (session.phoneVerified === false) return "need";
    return "unknown";
  });
  const [lockState, setLockState] = useState<"checking" | "ready" | "error">(
    () => (needsLockCheck(session) ? "checking" : "ready"),
  );

  useEffect(() => {
    const onPop = () => setLegalPage(legalFromLocation());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function openLegal(page: LegalKey) {
    const next = `/${page}`;
    if (window.location.pathname.replace(/\/+$/, "") !== next) {
      window.history.pushState({ legal: page }, "", next);
    }
    setLegalPage(page);
  }

  function closeLegal() {
    const state = window.history.state as { legal?: LegalKey } | null;
    if (state?.legal) {
      window.history.back();
      return;
    }
    setLegalPage(null);
    if (legalFromLocation()) window.history.pushState({}, "", "/");
  }

  function checkCustomerLock(id: string) {
    setLockState("checking");
    loadCustomer(id).then((r) => {
      if (r === "missing") doLogout(); // бүртгэл устсан — хуучин session-ыг хаана
      else setLockState(r === "ok" ? "ready" : "error");
    });
  }

  useEffect(() => {
    if (!needsPhone(session) || !session) return;
    let cancelled = false;
    loadPhoneGate(session.role as "customer" | "courier", session.id).then((state) => {
      if (cancelled) return;
      setPhoneGate(state);
      if (state === "ok" || state === "need") {
        setSession((cur) => {
          if (!cur) return cur;
          const next = { ...cur, phoneVerified: state === "ok" };
          localStorage.setItem(SESSION_KEY, JSON.stringify(next));
          return next;
        });
      }
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, session?.role, phoneTry]);

  // If a customer session was restored from localStorage, load their saved data
  useEffect(() => {
    if (session?.role === "customer") {
      if (needsLockCheck(session)) checkCustomerLock(session.id);
      else loadCustomer(session.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleLogin(role: UserRole, id: string, name: string, phone: string, viaAdmin = false, phoneVerified?: boolean) {
    const s: Session = { role, id, name, phone, viaAdmin, phoneVerified };
    setSession(s);
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    setPinVerified(true);
    setPinError("");
    setLockState("ready"); // дөнгөж нэвтэрсэн — дахин асуух шаардлагагүй
    if (role === "customer") loadCustomer(id);
    if (viaAdmin || (role !== "customer" && role !== "courier")) setPhoneGate("ok");
    else if (phoneVerified === true) setPhoneGate("ok");
    else if (phoneVerified === false) setPhoneGate("need");
    else setPhoneGate("unknown");
  }

  function markPhoneVerified(phone: string) {
    setSession((cur) => {
      if (!cur) return cur;
      const next = { ...cur, phone, phoneVerified: true };
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      return next;
    });
    setPhoneGate("ok");
  }

  /**
   * Супер админ сонгосон role-оор үзнэ. Анхны супер админ session-ыг
   * хадгалж авснаар хүссэн үедээ буцаж орно.
   */
  function viewAs(role: UserRole, id: string, name: string, phone: string) {
    if (!session) return;
    const back = adminReturn ?? session;
    if (!adminReturn) {
      setAdminReturn(back);
      localStorage.setItem(ADMIN_RETURN_KEY, JSON.stringify(back));
    }
    clearCustomer();
    setMyOrderId(null);
    handleLogin(role, id, name, phone, true);
    setSwitcherOpen(false);
  }

  /** Role-оор үзэхээ больж супер админ руугаа буцах */
  function exitViewAs() {
    if (!adminReturn) return;
    clearCustomer();
    setMyOrderId(null);
    setSwitcherOpen(false);
    setAdminReturn(null);
    localStorage.removeItem(ADMIN_RETURN_KEY);
    handleLogin(adminReturn.role, adminReturn.id, adminReturn.name, adminReturn.phone);
  }

  // DB хаалттай (migration 22) үед Supabase session-гүй хуучин нэвтрэлтийг
  // дахин нэвтрүүлнэ — эс бөгөөс өгөгдөл хоосон харагдана.
  useEffect(() => {
    if (!session || !store.authRequired) return;
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) doLogout();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, store.authRequired]);

  function doLogout() {
    void signOutSession();
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(ADMIN_RETURN_KEY);
    setAdminReturn(null);
    setSession(null);
    setMyOrderId(null);
    setPinVerified(false);
    setPinError("");
    setConfirmLogout(false);
    setLandingDone(false);
    setSwitcherOpen(false);
    clearCustomer();
  }

  // Logout buttons ask for confirmation first
  const requestLogout = () => setConfirmLogout(true);

  // ── Хууль эрх зүйн хуудсууд ──────────────────────────────────────
  if (legalPage) {
    return <LegalPage page={legalPage} onBack={closeLegal} />;
  }

  // ── Нүүр хуудас — зөвхөн нэвтрээгүй зочинд (эсвэл гарсны дараа) ─────
  if (!landingDone) {
    return (
      <Landing
        hasSession={!!session}
        tariff={store.loading ? null : store.tariff}
        onStart={(mode) => { setLoginMode(mode); setLandingDone(true); }}
        onLegal={openLegal}
      />
    );
  }

  if (!session) {
    return (
      <LoginPage
        onLogin={(role, id, name, phone, phoneVerified) => handleLogin(role, id, name, phone, false, phoneVerified)}
        resolveByPhone={store.resolveByPhone}
        initialMode={loginMode}
        onBack={() => setLandingDone(false)}
      />
    );
  }

  // Түгжээ шалгаж байна / шалгаж чадсангүй
  if (needsLockCheck(session) && lockState !== "ready") {
    if (lockState === "checking") return <LoadingScreen />;
    return (
      <div className="min-h-dvh bg-background text-foreground flex flex-col items-center justify-center gap-4 px-8 text-center">
        <Logo />
        <div>
          <p className="text-lg font-bold">Холбогдож чадсангүй</p>
          <p className="text-sm text-muted-foreground mt-1">Интернэт холболтоо шалгаад дахин оролдоно уу.</p>
        </div>
        <button
          onClick={() => checkCustomerLock(session.id)}
          className="w-full max-w-xs bg-primary text-primary-foreground py-3.5 rounded-2xl font-bold hover:bg-primary/90 transition-colors"
        >
          Дахин оролдох
        </button>
        <button onClick={doLogout} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
          Өөр дугаараар нэвтрэх
        </button>
      </div>
    );
  }

  // Customer with lock set → require PIN or Pattern before entering app.
  // Сервер шалгана; зөв бол Supabase session шинэчлэгдэнэ.
  async function unlock(entered: string, wrongMsg: string) {
    if (!session) return;
    const r = await authLogin(session.phone, entered);
    if (r.ok) {
      await applySession(r);
      setPinVerified(true);
      setPinError("");
    } else {
      setPinError(r.status === 401 ? wrongMsg : r.error ?? wrongMsg);
    }
  }
  if (session.role === "customer" && hasLock && !pinVerified && !session.viaAdmin) {
    const greeting = `Сайн байна уу, ${session.name.split(".")[0] ?? session.name}!`;
    return (
      <div className="min-h-dvh bg-background text-foreground flex flex-col" style={{ fontFamily: "var(--font-body)" }}>
        <div className="px-5 pt-6">
          <Logo />
        </div>
        <div className="flex-1 flex items-center justify-center">
          {pattern ? (
            <PatternLock
              title={greeting}
              subtitle="Pattern зурна уу"
              error={pinError}
              onComplete={(entered) => void unlock(entered, "Pattern буруу байна. Дахин зурна уу.")}
              onCancel={doLogout}
            />
          ) : (
            <PinPad
              title={greeting}
              subtitle="PIN кодоо оруулна уу"
              error={pinError}
              onComplete={(entered) => void unlock(entered, "PIN код буруу байна. Дахин оролдоно уу.")}
              onCancel={doLogout}
            />
          )}
        </div>
      </div>
    );
  }

  // Logged-in screens need DB data — show a loading screen until it arrives
  if (store.loading || (needsPhone(session) && (phoneGate === "unknown" || phoneGate === "error"))) {
    if (phoneGate === "error") {
      return (
        <div className="min-h-dvh bg-background text-foreground flex flex-col items-center justify-center gap-4 px-8 text-center">
          <Logo />
          <p className="text-sm text-muted-foreground">Утасны баталгаажуулалтыг шалгаж чадсангүй.</p>
          <button onClick={() => { setPhoneGate("unknown"); setPhoneTry((n) => n + 1); }} className="text-sm text-primary font-semibold">Дахин оролдох</button>
          <button onClick={doLogout} className="text-sm text-muted-foreground">Гарах</button>
        </div>
      );
    }
    return <LoadingScreen />;
  }

  const activeCustomerOrder = session.role === "customer"
    ? store.orders.find((o) => o.customerId === session.id && ACTIVE_STATUSES.includes(o.status))
    : undefined;
  const activeCourierOrder = session.role === "courier"
    ? store.orders.find((o) => o.courierId === session.id && (o.status === "томилогдсон" || o.status === "авсан"))
    : undefined;
  const phoneBlocked = phoneGate === "need" && needsPhone(session);
  if (phoneBlocked && session.role === "customer" && !activeCustomerOrder) {
    return <PhoneGate phone={session.phone} onLogout={doLogout} onDone={markPhoneVerified} />;
  }
  if (phoneBlocked && session.role === "courier" && !activeCourierOrder) {
    return (
      <PhoneGate
        phone={session.phone}
        onLogout={doLogout}
        onDone={markPhoneVerified}
        body="Хүргэлт таны дугаар дээр очно. Нэг удаа баталгаажуулсны дараа ажилд гарна."
      />
    );
  }

  return (
    <>
      {/* Супер админ өөр role-оор үзэж байгааг сануулах мөр */}
      {adminReturn && session.viaAdmin && (
        <ViewAsBar
          label={session.name}
          onSwitch={() => setSwitcherOpen(true)}
          onExit={exitViewAs}
        />
      )}
      {switcherOpen && (
        <div className="fixed inset-0 z-[120] bg-background overflow-y-auto">
          <RoleSwitcher
            operatorAccounts={store.operatorAccounts}
            courierAccounts={store.courierAccounts}
            customerAccounts={store.customerAccounts}
            partners={store.partners}
            currentRole={session.viaAdmin ? session.role : undefined}
            onClose={() => setSwitcherOpen(false)}
            onEnter={viewAs}
          />
        </div>
      )}

      {/* Нэвтэрсний дараа апп суулгаагүй бол нэг удаа асууна */}
      {!session.viaAdmin && <InstallPrompt role={session.role} />}

      {session.role === "superadmin" && (
        <SuperadminApp
          operatorAccounts={store.operatorAccounts}
          courierAccounts={store.courierAccounts}
          customerAccounts={store.customerAccounts}
          partners={store.partners}
          bankInfo={store.bankInfo}
          onAddOperator={store.addOperator}
          onUpdateOperator={store.updateOperator}
          onDeleteOperator={store.deleteOperator}
          onAddCourier={store.addCourier}
          onUpdateCourier={store.updateCourier}
          onDeleteCourier={store.deleteCourier}
          onResetCustomerAuth={store.resetCustomerAuth}
          onVerifyCourier={store.verifyCourier}
          onUpdatePartnerAccess={store.updatePartnerAccess}
          feedback={store.feedback}
          onHandleFeedback={store.setFeedbackHandled}
          onAddPartner={store.addPartner}
          onUpdatePartner={store.updatePartner}
          onSetPartnerLocation={store.setPartnerLocation}
          onDeletePartner={store.deletePartner}
          onUpdateBankInfo={store.updateBankInfo}
          tariff={store.tariff}
          onUpdateTariff={store.updateTariff}
          ordersOpen={store.ordersOpen}
          onSetOrdersOpen={store.setOrdersOpen}
          onViewAs={() => setSwitcherOpen(true)}
          onLogout={requestLogout}
        />
      )}

      {session.role === "customer" && (
        <CustomerApp
          ordersOpen={store.ordersOpen}
          onCheckOrdersOpen={store.checkOrdersOpen}
          orders={store.orders}
          partners={store.partners}
          products={store.products}
          tariff={store.tariff}
          bankInfo={store.bankInfo}
          courierDocs={(courierId) => {
            const c = store.courierAccounts.find((x) => x.id === courierId);
            if (!c) return undefined;
            return {
              vehicle: c.vehicle,
              photoUrl: c.photoUrl,
              licensePhotoUrl: c.licensePhotoUrl,
              licenseNo: c.licenseNo,
              licenseClass: c.licenseClass,
              licenseExpiry: c.licenseExpiry,
              carPhotoUrl: c.carPhotoUrl,
              plate: c.plate,
              verified: c.verified,
              verifiedAt: c.verifiedAt,
            };
          }}
          courierRating={(courierId) => store.courierAccounts.find((x) => x.id === courierId)?.rating}
          onAddOrder={store.addOrder}
          onCancelOrder={store.cancelOrder}
          onConfirmOrder={store.confirmOrder}
          onCreatePayment={store.createPayment}
          onCheckPayment={store.checkPayment}
          onMarkPaid={store.markOrderPaid}
          testPayments={!!session.viaAdmin || import.meta.env.VITE_PAYMENT_PROVIDER === "mock"}
          viewAs={!!session.viaAdmin}
          onRate={store.rateOrder}
          onFeedback={store.submitFeedback}
          setMyOrderId={setMyOrderId}
          userName={session.name}
          userId={session.id}
          userPhone={session.phone}
          onUpdateAuth={(authMethod, authKey) => store.updateCustomerAuth(session.id, authMethod, authKey)}
          onLogout={requestLogout}
          phoneVerified={phoneGate === "off" ? null : phoneGate === "ok"}
          onPhoneChanged={markPhoneVerified}
          phoneUnverified={phoneBlocked}
          onRequestVerify={() => setVerifySheet(true)}
          myOrderId={phoneBlocked && activeCustomerOrder ? activeCustomerOrder.id : myOrderId}
        />
      )}

      {session.role === "operator" && (
        <OperatorApp
          orders={store.orders}
          couriers={store.couriers}
          operatorId={session.id}
          operatorName={session.name}
          onSetPrice={store.operatorSetPrice}
          onAssign={store.assignCourier}
          onMarkPaid={store.markOrderPaid}
          onCancelOrder={store.cancelOrder}
          onUpdateStatus={() => { }}
          notify={!session.viaAdmin}
          onLogout={requestLogout}
        />
      )}

      {session.role === "courier" && (
        <CourierApp
          orders={store.orders}
          courierId={session.id}
          courierName={session.name}
          courierInfo={store.couriers.find((c) => c.id === session.id)}
          account={store.courierAccounts.find((c) => c.id === session.id)}
          onSaveDocs={(docs) => store.updateCourierDocs(session.id, docs)}
          onPickup={(id) => store.courierUpdateStatus(id, "авсан")}
          onDeliver={(id) => store.courierUpdateStatus(id, "хүргэгдсэн")}
          onLogout={requestLogout}
          shareLocation={!session.viaAdmin}
          courierAccounts={store.courierAccounts}
          onClaim={(orderId) => store.claimOrder(orderId, session.id)}
          onSetOnline={(on) => store.setCourierOnline(session.id, on)}
          phoneVerified={phoneGate === "off" ? null : phoneGate === "ok"}
          onPhoneChanged={markPhoneVerified}
          phoneUnverified={phoneBlocked && session.role === "courier"}
          onRequestVerify={() => setVerifySheet(true)}
        />
      )}

      {session.role === "partner" && (
        <PartnerApp
          partner={store.partners.find((x) => x.id === session.id)}
          products={store.products.filter((x) => x.partnerId === session.id)}
          onAddProduct={store.addProduct}
          onUpdateProduct={store.updateProduct}
          onDeleteProduct={store.deleteProduct}
          onSaveQr={(url) => store.updatePartnerAccess(session.id, { paymentQrUrl: url })}
          onLogout={requestLogout}
        />
      )}

      {verifySheet && (
        <div className="fixed inset-0 z-[80] bg-background overflow-y-auto">
          <PhoneGate
            phone={session.phone}
            onLogout={doLogout}
            onDone={(phone) => { markPhoneVerified(phone); setVerifySheet(false); }}
          />
        </div>
      )}

      <AnimatePresence>
        {confirmLogout && (
          <motion.div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center px-6" style={{ fontFamily: "var(--font-body)" }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <motion.div className="bg-card border border-border rounded-2xl w-full max-w-xs p-6 text-center"
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: "spring", damping: 25, stiffness: 300 }}>
              <div className="w-12 h-12 rounded-full bg-destructive/15 border border-destructive/30 flex items-center justify-center mx-auto mb-4">
                <LogOut className="w-5 h-5 text-destructive" />
              </div>
              <p className="font-bold mb-1" style={{ fontFamily: "var(--font-display)" }}>Гарахдаа итгэлтэй байна уу?</p>
              <p className="text-sm text-muted-foreground mb-5">Та дахин нэвтрэх шаардлагатай болно.</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmLogout(false)}
                  className="flex-1 border border-border py-2.5 rounded-xl text-sm hover:bg-secondary/50 transition-colors"
                >
                  Болих
                </button>
                <button
                  onClick={doLogout}
                  className="flex-1 bg-destructive text-white py-2.5 rounded-xl text-sm hover:bg-destructive/90 transition-colors"
                >
                  Гарах
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// /mock — хөгжүүлэлтийн туршилтын хуудас (MockPage.tsx). Supabase-гүйгээр
// ажиллах тул store ачаалахгүй. Зохиомол өгөгдөлтэй тул зөвхөн локал (dev) дээр.
const MockPage = import.meta.env.DEV ? lazy(() => import("./components/MockPage").then((m) => ({ default: m.MockPage }))) : null;
const isMockRoute = typeof window !== "undefined" && /^\/mock\/?$/.test(window.location.pathname);

export default function App() {
  return (
    <UserProvider>
      <UndoProvider>
        {MockPage && isMockRoute ? <Suspense fallback={null}><MockPage /></Suspense> : <Inner />}
      </UndoProvider>
    </UserProvider>
  );
}
