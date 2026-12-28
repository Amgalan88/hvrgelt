import { StepPills } from "../shared/StepPills";
import { OrderScene, type SceneKind } from "../shared/OrderScene";
import { useState, useEffect, type FormEvent, type ReactNode } from "react";
import { VEHICLES, VEHICLE_ICON, isMotorized, type Vehicle } from "../../lib/vehicles";
import { VEHICLE_REACH } from "../../lib/dispatch";
import { ArrowLeft, Phone, Smartphone } from "lucide-react";
import { Segment } from "../shared/Bars";
import { Field, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { Logo as AppLogo } from "../shared/Logo";
import { MenuRow } from "../shared/Menu";
import { OrderCard, RowNumber, mainBtn, quietBtn, softBtn, titleCls } from "../shared/OrderCard";
import { roundBtn } from "../shared/Sheet";
import { Spinner } from "../shared/Spinner";
import type { UserRole } from "../shared/types";
import type { AccountLookup, AuthMethod } from "../shared/store";
import { PasswordField } from "../shared/PasswordField";
import { PatternLock } from "../shared/PatternLock";
import { normalizePhone, isValidPhone } from "../../lib/phone";
import { authLogin, authSetup, authRegister, authResetPassword, applySession, type AuthResult } from "../../lib/authApi";
import { passwordProblem } from "../../../../server/password";
import { PhoneVerify } from "./PhoneVerify";
import { PHONES, WORK_HOURS } from "../../lib/contact";

interface LoginPageProps {
  onLogin: (role: UserRole, id: string, name: string, phone: string, phoneVerified?: boolean) => void;
  resolveByPhone: (phone: string) => Promise<AccountLookup | null>;
  /** Бүртгэлгүй дугаар оруулбал аль төрлөөр бүртгүүлэхийг урьдчилан сонгоно */
  initialMode?: LoginMode;
  /** Нүүр хуудас руу буцах */
  onBack?: () => void;
}

/** Нэвтрэх/бүртгүүлэх урсгалыг 2 салгана */
type LoginMode = "customer" | "courier";

/** Бүртгэлд — хэрэгсэл бүрийн шаардах баримт, хүрэх зай */
const VEHICLE_CHOICES = VEHICLES.map((key) => ({
  key,
  emoji: VEHICLE_ICON[key],
  needs: isMotorized(key) ? "Цээж зураг, жолооны үнэмлэх, хэрэгслийн зураг" : "Цээж зураг, иргэний үнэмлэх",
  note: VEHICLE_REACH[key] ? `ойрхон захиалга (${VEHICLE_REACH[key].tripKm} км хүртэл)` : undefined,
}));

/**
 * phone → password                       (энгийн нэвтрэлт)
 *       → password → setup               (нэг удаагийн нууц үг, эсвэл хуучин PIN/pattern)
 *       → register → register-verify     (шинэ дугаар)
 *       → reset-verify → reset           (мартсан, эсвэл админ цэвэрлэсэн)
 */
type Screen = "phone" | "password" | "setup" | "register" | "register-verify" | "reset-verify" | "reset";

const SAVED_PHONE_KEY = "hvrgelt_last_phone";

const REGISTER_STEPS = ["Дугаар", "Мэдээлэл", "Баталгаа"] as const;
const RESET_STEPS = ["SMS код", "Нууц үг"] as const;

/** Нэвтрэлтийн бүх дэлгэцийн хүрээ: буцах товч, алхам, гарчиг, агуулга */
function Shell({ back, title, intro, steps, step = 0, scene, children }: {
  back?: { label: string; onClick: () => void };
  title: string;
  intro?: ReactNode;
  /** Хэд хэдэн дэлгэцтэй урсгалын алхмууд */
  steps?: readonly string[];
  step?: number;
  scene?: SceneKind;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col md:justify-center">
      <main className="w-full max-w-[440px] mx-auto px-6 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] md:py-10 space-y-[9px]">
        <div className="h-[50px] flex items-center gap-3">
          {back && <button type="button" onClick={back.onClick} aria-label={back.label} className={roundBtn}><ArrowLeft className="w-5 h-5" /></button>}
          <AppLogo size="sm" />
        </div>
        {steps && <StepPills steps={steps} current={step} />}
        {scene && <OrderScene kind={scene} />}
        <div className="space-y-1.5 pb-2">
          <h1 className={titleCls}>{title}</h1>
          {intro && <p className="text-[14px] leading-[20px] text-muted-foreground">{intro}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}

function ErrorNote({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{children}</p> : null;
}

/** Нэвтэрч буй дугаар. Нууц үг хадгалагч энэ талбарыг хэрэглэгчийн нэр гэж таньна */
function PhoneRow({ phone, onChange }: { phone: string; onChange?: () => void }) {
  return (
    <OrderCard>
      <div className="flex items-center gap-2.5 px-3 py-2 min-h-[58px]">
        <RowNumber n={<Smartphone className="w-4 h-4" />} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] leading-[15px] font-semibold text-muted-foreground">Утасны дугаар</p>
          <input
            name="username"
            autoComplete="username"
            aria-label="Утасны дугаар"
            readOnly
            tabIndex={-1}
            value={phone}
            className="block w-full bg-transparent text-[15px] leading-5 font-bold tabular focus:outline-none"
          />
        </div>
        {onChange && <button type="button" onClick={onChange} className={softBtn}>Солих</button>}
      </div>
    </OrderCard>
  );
}

function HelpPhones() {
  return (
    <div className="pt-4 space-y-1.5">
      <p className="text-[13px] leading-[18px] text-muted-foreground">Оператор, дэлгүүр эсвэл дугаар тань өөрчлөгдсөн бол залгаарай. Ажлын цаг {WORK_HOURS}.</p>
      <OrderCard>{PHONES.map((p) => <MenuRow key={p.tel} icon={Phone} label={<span className="tabular">{p.label}</span>} href={`tel:${p.tel}`} />)}</OrderCard>
    </div>
  );
}

export function LoginPage({ onLogin, resolveByPhone, initialMode = "customer", onBack }: LoginPageProps) {
  const [screen, setScreen] = useState<Screen>("phone");
  const [mode, setMode] = useState<LoginMode>(initialMode);
  const [savedPhone] = useState(() => localStorage.getItem(SAVED_PHONE_KEY) ?? "");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState<AuthMethod>("password");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [greeting, setGreeting] = useState("");
  const [name, setName] = useState("");
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [verificationId, setVerificationId] = useState<string | null>(null);

  // Сервер 5 буруу оролдлогын дараа түгжинэ — үлдсэн хугацааг харуулна
  const [lockUntil, setLockUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.ceil((lockUntil - now) / 1000));
  useEffect(() => {
    if (!lockUntil) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [lockUntil]);

  const clean = normalizePhone(phone);
  const newProblem = passwordProblem(newPassword, clean);

  function go(next: Screen) {
    setError("");
    setScreen(next);
  }

  function toPhone() {
    setPassword("");
    setNewPassword("");
    setVerificationId(null);
    setLockUntil(0);
    go("phone");
  }

  function startReset() {
    setVerificationId(null);
    setNewPassword("");
    go("reset-verify");
  }

  /** Нэг үйлдэл хоёр удаа явахаас сэргийлнэ */
  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch {
      setError("Сүлжээний алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  async function finish(r: AuthResult) {
    if (!r.role || !r.id) {
      setError("Нэвтэрч чадсангүй. Дахин оролдоно уу.");
      return;
    }
    await applySession(r);
    localStorage.setItem(SAVED_PHONE_KEY, clean);
    onLogin(r.role, r.id, r.name ?? "", clean, r.phoneVerified);
  }

  const submitPhone = () => run(async () => {
    const found = await resolveByPhone(clean);
    setPassword("");
    setNewPassword("");
    if (!found) return go("register");
    setMethod(found.authMethod);
    if (found.authMethod === "reset") return startReset();
    go("password");
  });

  const submitPassword = (entered = password) => run(async () => {
    const r = await authLogin(clean, entered);
    if (!r.ok) {
      if (r.lockedUntil && r.lockedUntil > Date.now()) {
        setNow(Date.now());
        setLockUntil(r.lockedUntil);
      } else if (r.status === 401) {
        const what = method === "pin" ? "PIN" : method === "pattern" ? "Pattern" : "Нууц үг";
        setError(`${what} буруу байна.${r.attemptsLeft != null && r.attemptsLeft <= 3 ? ` ${r.attemptsLeft} оролдлого үлдлээ.` : ""}`);
      } else setError(r.error ?? "Алдаа гарлаа. Дахин оролдоно уу.");
      return;
    }
    if (r.needsSetup) {
      setPassword(entered); // сервер шинэ нууц үг тохируулахад дахин шалгана
      setGreeting((r.name ?? "").split(".").pop()?.trim() ?? "");
      go("setup");
      return;
    }
    await finish(r);
  });

  const submitSetup = () => run(async () => {
    const r = await authSetup(clean, password, newPassword);
    if (!r.ok) return setError(r.error ?? "Тохируулж чадсангүй. Дахин оролдоно уу.");
    await finish(r);
  });

  async function register(id?: string) {
    const r = await authRegister({
      role: mode,
      name: name.trim(),
      phone: clean,
      vehicle: mode === "courier" ? vehicle ?? "явган" : undefined,
      key: newPassword,
      verificationId: id,
    });
    if (!r.ok) return setError(r.error ?? "Бүртгэхэд алдаа гарлаа. Дахин оролдоно уу.");
    await finish(r);
  }

  const submitRegister = () => run(async () => {
    const res = await fetch("/api/phone-verify?ready=1").catch(() => null);
    const d = await res?.json().catch(() => ({}));
    // 25.sql ажиллаагүй, эсвэл локал дээр API байхгүй — баталгаажуулалтгүй үргэлжилнэ.
    // Сервер бэлэн бол register өөрөө баталгаажуулалтыг шаардсаар байна.
    if (!res || res.status === 404 || d?.ready === false) return register();
    setVerificationId(null);
    go("register-verify");
  });

  const submitReset = () => run(async () => {
    const r = await authResetPassword({ phone: clean, verificationId: verificationId ?? "", key: newPassword });
    if (!r.ok) return setError(r.error ?? "Сольж чадсангүй. Дахин оролдоно уу.");
    await finish(r);
  });

  const onSubmit = (fn: () => unknown) => (e: FormEvent) => {
    e.preventDefault();
    void fn();
  };

  const submitLabel = (label: string) => (busy ? <><Spinner className="w-5 h-5" /> Түр хүлээнэ үү</> : <>{label} <FlowIcon name="arrow" /></>);
  const newPasswordError = newPassword.length >= 8 && newProblem ? newProblem : undefined;

  // ── Утасны дугаар ─────────────────────────────────────────────────
  if (screen === "phone") {
    return (
      <Shell
        back={onBack && { label: "Нүүр хуудас", onClick: onBack }}
        title="Утасны дугаараа бичээрэй"
        intro={mode === "courier" ? "Хүргэгчээр нэвтэрнэ. Бүртгэлгүй бол дараагийн алхамд бүртгүүлнэ." : "Бүртгэлгүй бол дараагийн алхамд шууд бүртгүүлнэ."}
        scene={mode === "courier" ? "dropoff" : "pickup"}
      >
        <form onSubmit={onSubmit(submitPhone)} className="space-y-3">
          {savedPhone && !phone && (
            <OrderCard>
              <div className="flex items-center gap-2.5 px-3 py-2 min-h-[58px]">
                <RowNumber n={<Smartphone className="w-4 h-4" />} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] leading-[15px] font-semibold text-muted-foreground">Сүүлд нэвтэрсэн</span>
                  <span className="block text-[15px] leading-5 font-bold tabular">{savedPhone}</span>
                </span>
                <button type="button" onClick={() => { setPhone(savedPhone); setError(""); }} className={`${softBtn} hv-next`}>Сонгох</button>
              </div>
            </OrderCard>
          )}
          <div className="space-y-1.5">
            <label htmlFor="login-phone" className="block text-[13px] leading-[17px] font-bold">Утасны дугаар</label>
            <div className={`relative rounded-[12px] ${!isValidPhone(phone) && (!savedPhone || phone) ? "hv-next hv-next-field" : ""}`}>
              <span aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-[15px] leading-5 font-medium text-muted-foreground tabular">+976</span>
              <input
                id="login-phone"
                name="username"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setError(""); }}
                placeholder="9900 0000"
                type="tel"
                inputMode="numeric"
                autoComplete="username tel-national"
                autoFocus
                className={`${fieldCls} !pl-[58px] !min-h-[52px] !text-[18px] !leading-6 !font-bold tabular`}
              />
            </div>
          </div>
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" disabled={!isValidPhone(phone) || busy} className={`${mainBtn} hv-next`}>{submitLabel("Үргэлжлүүлэх")}</button>
        </form>
      </Shell>
    );
  }

  // ── Нууц үг ───────────────────────────────────────────────────────
  if (screen === "password") {
    const legacy = method === "pin" || method === "pattern";
    const lockNote = left > 0 && `Олон удаа буруу оруулсан. ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} хүлээгээд дахин оролдоно уу, эсвэл нууц үгээ сэргээнэ үү.`;
    return (
      <Shell
        back={{ label: "Буцах", onClick: toPhone }}
        title="Нэвтрэх"
        intro={legacy ? `${method === "pin" ? "PIN кодоо" : "Pattern-аа"} сүүлийн удаа оруулна уу. Дараа нь нууц үгээр солино.` : undefined}
      >
        <form onSubmit={onSubmit(() => submitPassword())} className="space-y-3">
          <PhoneRow phone={clean} onChange={toPhone} />
          {method === "pattern" ? (
            <>
              <PatternLock title="Pattern зурах" error={error || undefined} onComplete={left > 0 || busy ? () => {} : (p) => void submitPassword(p)} />
              <ErrorNote>{lockNote}</ErrorNote>
            </>
          ) : (
            <>
              <PasswordField
                label={method === "pin" ? "PIN код" : "Нууц үг"}
                pin={method === "pin"}
                value={password}
                onChange={(v) => { setPassword(v); setError(""); }}
                autoFocus
                next={!password && !left}
              />
              <ErrorNote>{lockNote || error}</ErrorNote>
              <button type="submit" disabled={!password || busy || left > 0} className={`${mainBtn} hv-next`}>{submitLabel("Нэвтрэх")}</button>
            </>
          )}
          <button type="button" onClick={startReset} className={`${quietBtn} ${left > 0 ? "hv-next" : ""}`}>Нууц үгээ мартсан уу?</button>
        </form>
      </Shell>
    );
  }

  // ── Өөрийн нууц үгээ анх тохируулах ───────────────────────────────
  if (screen === "setup") {
    return (
      <Shell
        back={{ label: "Буцах", onClick: toPhone }}
        title={greeting ? `Сайн байна уу, ${greeting}!` : "Нууц үгээ тохируулна уу"}
        intro="Шинэ нууц үгээ тохируулна уу. Энэ төхөөрөмж дээр гарах хүртлээ дахин оруулахгүй."
      >
        <form onSubmit={onSubmit(submitSetup)} className="space-y-3">
          <PhoneRow phone={clean} />
          <PasswordField label="Шинэ нууц үг" isNew autoFocus next={!!newProblem} value={newPassword} onChange={(v) => { setNewPassword(v); setError(""); }} error={newPasswordError} />
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" disabled={!!newProblem || busy} className={`${mainBtn} hv-next`}>{submitLabel("Хадгалаад нэвтрэх")}</button>
        </form>
      </Shell>
    );
  }

  // ── SMS-ээр сэргээх ───────────────────────────────────────────────
  if (screen === "reset-verify") {
    return (
      <Shell
        back={{ label: "Буцах", onClick: () => (method === "reset" ? toPhone() : go("password")) }}
        title="Нууц үг сэргээх"
        steps={RESET_STEPS}
        intro={method === "reset"
          ? "Таны нууц үг цэвэрлэгдсэн байна. Дугаараа SMS-ээр баталгаажуулаад шинээр тохируулна уу."
          : "Бүртгэлтэй дугаараа SMS-ээр баталгаажуулаад шинэ нууц үгээ тохируулна."}
      >
        <PhoneVerify
          purpose="reset"
          lockPhone
          phone={clean}
          onVerified={(id) => {
            if (id === "skip") return setError("SMS баталгаажуулалт түр ажиллахгүй байна. Дараа дахин оролдоно уу.");
            setVerificationId(id);
            if (id) go("reset");
          }}
        />
        <ErrorNote>{error}</ErrorNote>
        <HelpPhones />
      </Shell>
    );
  }

  if (screen === "reset") {
    return (
      <Shell back={{ label: "Буцах", onClick: startReset }} title="Шинэ нууц үг" steps={RESET_STEPS} step={1} intro="Дугаар баталгаажлаа. Бусад төхөөрөмж дээрх нэвтрэлт хаагдана.">
        <form onSubmit={onSubmit(submitReset)} className="space-y-3">
          <PhoneRow phone={clean} />
          <PasswordField label="Шинэ нууц үг" isNew autoFocus next={!!newProblem} value={newPassword} onChange={(v) => { setNewPassword(v); setError(""); }} error={newPasswordError} />
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" disabled={!!newProblem || busy} className={`${mainBtn} hv-next`}>{submitLabel("Хадгалаад нэвтрэх")}</button>
        </form>
      </Shell>
    );
  }

  // ── Бүртгүүлэх ────────────────────────────────────────────────────
  if (screen === "register-verify") {
    return (
      <Shell
        back={{ label: "Буцах", onClick: () => { setVerificationId(null); go("register"); } }}
        title="Утсаа баталгаажуулах"
        steps={REGISTER_STEPS}
        step={2}
        intro="Энэ дугаар таных гэдгийг SMS-ээр нэг удаа батална. Баталгаажмагц бүртгэл дуусна."
      >
        <PhoneVerify
          purpose="signup"
          role={mode}
          lockPhone
          phone={clean}
          onVerified={(id) => {
            setVerificationId(id);
            if (id) void run(() => register(id === "skip" ? undefined : id));
          }}
        />
        <div className="space-y-3">
          <ErrorNote>{error}</ErrorNote>
          {verificationId && (
            <button type="button" disabled={busy} onClick={() => void run(() => register(verificationId === "skip" ? undefined : verificationId))} className={`${mainBtn} hv-next`}>
              {submitLabel("Бүртгэлээ дуусгах")}
            </button>
          )}
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      back={{ label: "Буцах", onClick: toPhone }}
      steps={REGISTER_STEPS} step={1} title="Бүртгүүлэх"
      intro={mode === "courier" ? "Бүртгүүлсний дараа баримт бичгээ оруулна." : "Энэ дугаар бүртгэлгүй байна. Нэг удаа бүртгүүлээд шууд захиална."}
    >
      <form onSubmit={onSubmit(submitRegister)} className="space-y-3">
        <Segment
          label="Бүртгэлийн төрөл"
          value={mode}
          onChange={(key) => { setMode(key); setVerificationId(null); }}
          items={[{ key: "customer", label: "Захиалагч" }, { key: "courier", label: "Хүргэгч" }]}
        />
        <PhoneRow phone={clean} onChange={toPhone} />
        <Field label="Овог, нэр" next={!name.trim()}>
          {(id) => <input id={id} name="name" autoComplete="name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Б. Болд" className={fieldCls} />}
        </Field>
        <PasswordField label="Нууц үг" isNew next={!!name.trim() && !!newProblem} value={newPassword} onChange={(v) => { setNewPassword(v); setError(""); }} error={newPasswordError} />
        {mode === "courier" && (
          <div className="space-y-1.5">
            <p className="text-[13px] leading-[17px] font-bold">Юугаар хүргэх вэ?</p>
            <div role="radiogroup" aria-label="Тээврийн хэрэгсэл" className={`rounded-[18px] ${name.trim() && !newProblem && !vehicle ? "hv-next hv-next-field" : ""}`}>
              <OrderCard>
                {VEHICLE_CHOICES.map((v) => {
                  const on = vehicle === v.key;
                  return (
                    <button key={v.key} type="button" role="radio" aria-checked={on} onClick={() => setVehicle(v.key)} className={`w-full min-h-[58px] flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${on ? "bg-secondary" : "hover:bg-secondary/50"}`}>
                      <span aria-hidden className="shrink-0 w-8 text-center text-[22px] leading-none">{v.emoji}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] leading-[18px] font-semibold first-letter:uppercase">{v.key}</span>
                        <span className="block mt-0.5 text-[12px] leading-[16px] font-normal text-muted-foreground">{v.needs}{v.note ? ` · ${v.note}` : ""}</span>
                      </span>
                      <span aria-hidden className={`shrink-0 w-[22px] h-[22px] rounded-full flex items-center justify-center ${on ? "bg-primary text-primary-foreground" : "border-2 border-[var(--field-border)]"}`}>{on && <FlowIcon name="checkSmall" />}</span>
                    </button>
                  );
                })}
              </OrderCard>
            </div>
          </div>
        )}
        <ErrorNote>{error}</ErrorNote>
        <button
          type="submit"
          disabled={!name.trim() || !!newProblem || (mode === "courier" && !vehicle) || busy}
          className={`${mainBtn} hv-next`}
        >
          {submitLabel("Үргэлжлүүлэх")}
        </button>
        <p className="text-[12px] leading-[17px] text-muted-foreground text-center">
          Бүртгүүлснээр <a href="/terms" target="_blank" rel="noreferrer" className="underline">үйлчилгээний нөхцөл</a>, <a href="/privacy" target="_blank" rel="noreferrer" className="underline">нууцлалын бодлогыг</a> зөвшөөрнө.
        </p>
      </form>
    </Shell>
  );
}
