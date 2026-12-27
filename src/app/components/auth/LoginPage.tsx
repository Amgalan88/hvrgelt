import { StepPills } from "../shared/StepPills";
import { OrderScene, type SceneKind } from "../shared/OrderScene";
import { useState, useEffect, type FormEvent, type ReactNode } from "react";
import { VEHICLES, VEHICLE_ICON, isMotorized, type Vehicle } from "../../lib/vehicles";
import { VEHICLE_REACH } from "../../lib/dispatch";
import { ArrowRight, ArrowLeft, Smartphone, Truck, User } from "lucide-react";
import { Logo as AppLogo } from "../shared/Logo";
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

const backBtn =
  "inline-flex items-center min-h-11 gap-1.5 px-1 -ml-1 text-sm text-muted-foreground hover:text-foreground mb-4 self-start";
/** Идэвхгүй үед бүдэг улбар биш, саарал. */
const primaryBtn =
  "w-full min-h-[3.25rem] bg-primary text-primary-foreground rounded-2xl font-bold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100 disabled:cursor-not-allowed disabled:hover:bg-secondary";
const textInput =
  "w-full min-h-[3.25rem] bg-card md:bg-background border border-border rounded-2xl px-4 text-base focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition";
const linkBtn = "min-h-11 px-3 text-sm text-primary font-semibold hover:underline";

const REGISTER_STEPS = ["Дугаар", "Мэдээлэл", "Баталгаа"] as const;
const RESET_STEPS = ["SMS код", "Нууц үг"] as const;

/** Нэвтрэлтийн бүх дэлгэцийн хүрээ — утсан дээр бүтэн дэлгэц, компьютер дээр голд нь карт */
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
    <div className="min-h-dvh bg-background text-foreground flex flex-col md:justify-center px-5 py-6 md:py-10">
      <main className="w-full max-w-sm mx-auto md:max-w-md md:bg-card md:border md:border-border md:rounded-3xl md:p-8 md:shadow-sm flex flex-col">
        {back ? (
          <button type="button" onClick={back.onClick} className={backBtn}>
            <ArrowLeft className="w-4 h-4" /> {back.label}
          </button>
        ) : null}
        <div className="mb-6"><AppLogo /></div>
        {steps && <div className="mb-4"><StepPills steps={steps} current={step} /></div>}
        {scene && <OrderScene kind={scene} className="mb-5" />}
        <h1 className="text-[1.75rem] font-extrabold leading-tight">{title}</h1>
        {intro && <p className="text-muted-foreground text-sm mt-1.5 leading-relaxed">{intro}</p>}
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}

function ErrorNote({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="text-sm text-destructive bg-destructive/10 rounded-xl px-3.5 py-2.5">{children}</p> : null;
}

/** Нэвтэрч буй дугаар. Нууц үг хадгалагч энэ талбарыг хэрэглэгчийн нэр гэж таньна */
function PhoneRow({ phone, onChange }: { phone: string; onChange?: () => void }) {
  return (
    <div className="flex items-center gap-2 bg-secondary/60 rounded-2xl pl-4 pr-1 min-h-[3.25rem]">
      <Smartphone className="w-4 h-4 text-muted-foreground shrink-0" />
      <input
        name="username"
        autoComplete="username"
        aria-label="Утасны дугаар"
        readOnly
        tabIndex={-1}
        value={phone}
        className="flex-1 min-w-0 bg-transparent font-semibold tabular focus:outline-none"
      />
      {onChange && <button type="button" onClick={onChange} className={linkBtn}>Солих</button>}
    </div>
  );
}

function HelpPhones() {
  return (
    <p className="text-xs text-muted-foreground leading-relaxed mt-6">
      Оператор, партнёр бол эсвэл дугаар тань өөрчлөгдсөн бол залгаарай:{" "}
      {PHONES.map((p, i) => (
        <span key={p.tel}>{i > 0 && ", "}<a href={`tel:${p.tel}`} className="inline-block py-1 text-primary font-semibold tabular">{p.label}</a></span>
      ))}
      . Ажлын цаг {WORK_HOURS}.
    </p>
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

  const submitLabel = (label: string) => (busy ? <><Spinner className="w-4 h-4" /> Түр хүлээнэ үү</> : label);
  const newPasswordError = newPassword.length >= 8 && newProblem ? newProblem : undefined;

  // ── Утасны дугаар ─────────────────────────────────────────────────
  if (screen === "phone") {
    return (
      <Shell
        back={onBack && { label: "Нүүр хуудас", onClick: onBack }}
        title={mode === "courier" ? "Хүргэгчээр нэвтрэх" : "Тавтай морил"}
        intro="Утасны дугаараа оруулна уу. Бүртгэлгүй бол шууд бүртгүүлнэ."
        scene={mode === "courier" ? "dropoff" : "pickup"}
      >
        <form onSubmit={onSubmit(submitPhone)} className="space-y-4">
          <div>
            <label htmlFor="login-phone" className="text-xs font-medium text-muted-foreground block mb-1.5">Утасны дугаар</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium tabular">+976</span>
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
                className={`${textInput} pl-16 text-lg font-semibold tracking-wide tabular`}
              />
            </div>
          </div>
          {savedPhone && !phone && (
            <button
              type="button"
              onClick={() => { setPhone(savedPhone); setError(""); }}
              className="w-full min-h-11 flex items-center justify-between bg-secondary/60 hover:bg-secondary rounded-xl px-3.5 py-2.5 text-sm transition-colors"
            >
              <span className="flex items-center gap-2 text-muted-foreground"><Smartphone className="w-4 h-4" /> Сүүлд нэвтэрсэн</span>
              <span className="font-semibold tabular">{savedPhone}</span>
            </button>
          )}
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" disabled={!isValidPhone(phone) || busy} className={primaryBtn}>
            {busy ? submitLabel("") : <>Үргэлжлүүлэх <ArrowRight className="w-4 h-4" /></>}
          </button>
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
        <form onSubmit={onSubmit(() => submitPassword())} className="space-y-4">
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
              />
              <ErrorNote>{lockNote || error}</ErrorNote>
              <button type="submit" disabled={!password || busy || left > 0} className={primaryBtn}>{submitLabel("Нэвтрэх")}</button>
            </>
          )}
          <div className="text-center">
            <button type="button" onClick={startReset} className={linkBtn}>Мартсан уу?</button>
          </div>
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
        <form onSubmit={onSubmit(submitSetup)} className="space-y-4">
          <PhoneRow phone={clean} />
          <PasswordField label="Шинэ нууц үг" isNew autoFocus value={newPassword} onChange={(v) => { setNewPassword(v); setError(""); }} error={newPasswordError} />
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" disabled={!!newProblem || busy} className={primaryBtn}>{submitLabel("Хадгалаад нэвтрэх")}</button>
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
        <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>
        <HelpPhones />
      </Shell>
    );
  }

  if (screen === "reset") {
    return (
      <Shell back={{ label: "Буцах", onClick: startReset }} title="Шинэ нууц үг" steps={RESET_STEPS} step={1} intro="Дугаар баталгаажлаа. Бусад төхөөрөмж дээрх нэвтрэлт хаагдана.">
        <form onSubmit={onSubmit(submitReset)} className="space-y-4">
          <PhoneRow phone={clean} />
          <PasswordField label="Шинэ нууц үг" isNew autoFocus value={newPassword} onChange={(v) => { setNewPassword(v); setError(""); }} error={newPasswordError} />
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" disabled={!!newProblem || busy} className={primaryBtn}>{submitLabel("Хадгалаад нэвтрэх")}</button>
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
        <div className="mt-4 space-y-3">
          <ErrorNote>{error}</ErrorNote>
          {verificationId && (
            <button type="button" disabled={busy} onClick={() => void run(() => register(verificationId === "skip" ? undefined : verificationId))} className={primaryBtn}>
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
      <form onSubmit={onSubmit(submitRegister)} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 bg-secondary rounded-2xl" role="radiogroup" aria-label="Бүртгэлийн төрөл">
          {([
            { key: "customer", label: "Үйлчлүүлэгч", icon: User },
            { key: "courier", label: "Хүргэгч", icon: Truck },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={mode === key}
              onClick={() => { setMode(key); setVerificationId(null); }}
              className={`flex items-center justify-center gap-2 min-h-11 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                mode === key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        <PhoneRow phone={clean} onChange={toPhone} />
        <div>
          <label htmlFor="reg-name" className="text-xs font-medium text-muted-foreground block mb-1.5">Овог нэр</label>
          <input id="reg-name" name="name" autoComplete="name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Б. Болд" className={textInput} />
        </div>
        <PasswordField label="Нууц үг" isNew value={newPassword} onChange={(v) => { setNewPassword(v); setError(""); }} error={newPasswordError} />
        {mode === "courier" && (
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Юугаар хүргэх вэ?</p>
            <div className="bg-card md:bg-background border border-border rounded-2xl divide-y divide-border overflow-hidden" role="radiogroup" aria-label="Тээврийн хэрэгсэл">
              {VEHICLE_CHOICES.map((v) => {
                const on = vehicle === v.key;
                return (
                  <button
                    key={v.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setVehicle(v.key)}
                    className={`w-full min-h-11 flex items-center gap-3 px-3.5 py-3 text-left transition-colors ${on ? "bg-primary/10" : "hover:bg-secondary/50"}`}
                  >
                    <span className="text-2xl leading-none w-8 text-center">{v.emoji}</span>
                    <span className="flex-1 min-w-0">
                      <span className={`block text-sm font-semibold capitalize ${on ? "text-primary" : ""}`}>{v.key}</span>
                      <span className="block text-xs text-muted-foreground leading-snug">
                        {v.needs}{v.note ? ` · ${v.note}` : ""}
                      </span>
                    </span>
                    <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${on ? "border-primary" : "border-border"}`}>
                      {on && <span className="w-2.5 h-2.5 rounded-full bg-primary" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <ErrorNote>{error}</ErrorNote>
        <button
          type="submit"
          disabled={!name.trim() || !!newProblem || (mode === "courier" && !vehicle) || busy}
          className={primaryBtn}
        >
          {submitLabel("Үргэлжлүүлэх")}
        </button>
        <p className="text-xs text-muted-foreground text-center leading-relaxed">
          Бүртгүүлснээр <a href="/terms" target="_blank" rel="noreferrer" className="underline">үйлчилгээний нөхцөл</a>, <a href="/privacy" target="_blank" rel="noreferrer" className="underline">нууцлалын бодлогыг</a> зөвшөөрнө.
        </p>
      </form>
    </Shell>
  );
}
