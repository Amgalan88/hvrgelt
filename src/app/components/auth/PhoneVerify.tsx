// Утасны талбар + Verify.MN: хэрэглэгч кодоо өөрийн утаснаасаа 144773 руу SMS-ээр илгээнэ.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, MessageSquare, Smartphone } from "lucide-react";
import { authSetPhone } from "../../lib/authApi";
import { normalizePhone } from "../../lib/phone";
import { supabase } from "../../lib/supabase";
import { Field, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { Logo } from "../shared/Logo";
import { MenuRow } from "../shared/Menu";
import { OrderCard, OrderNotice, OrderRow, mainBtn, quietBtn, softBtn, titleCls } from "../shared/OrderCard";
import { Sheet, roundBtn } from "../shared/Sheet";

export type PhonePurpose = "signup" | "reset" | "phone";

type Session = { id: string; code: string; shortcode: string; expiresAt: string; mock: boolean };
type Stage = "idle" | "starting" | "pending" | "verified" | "expired";

const POLL_MS = 3000;

/** Талбарын хажуугийн товч. Идэвхгүй үед саарал */
const sideBtn = "shrink-0 min-h-12 px-3 rounded-[12px] text-[13px] leading-[17px] font-bold disabled:bg-secondary disabled:text-muted-foreground";

export function PhoneVerify({
  phone,
  onPhone,
  purpose = "signup",
  role,
  lockPhone = false,
  onVerified,
}: {
  phone: string;
  onPhone?: (v: string) => void;
  purpose?: PhonePurpose;
  role?: "customer" | "courier";
  lockPhone?: boolean;
  onVerified: (id: string | null) => void;
}) {
  const [stage, setStage] = useState<Stage>("idle");
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  const [left, setLeft] = useState(0);
  const [ios, setIos] = useState(false);
  /** SMS бичих цонхыг нээсэн: одоо зөвхөн хүлээнэ */
  const [opened, setOpened] = useState(false);
  const checking = useRef(false);
  const verifiedRef = useRef(onVerified);
  verifiedRef.current = onVerified;
  const clean = normalizePhone(phone);

  useEffect(() => {
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
  }, []);

  useEffect(() => {
    if (stage !== "pending" || !session) return;
    const check = async () => {
      if (checking.current) return;
      checking.current = true;
      try {
        const r = await fetch(`/api/phone-verify?id=${encodeURIComponent(session.id)}`, { cache: "no-store" });
        const { status } = await r.json();
        if (status === "VERIFIED") {
          setStage("verified");
          verifiedRef.current(session.id);
        }
        if (status === "EXPIRED") setStage("expired");
      } catch {
        // сүлжээний түр алдаа: дараагийн удаа дахин шалгана
      } finally {
        checking.current = false;
      }
    };
    const timer = window.setInterval(check, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    const tick = window.setInterval(() => {
      const ms = new Date(session.expiresAt).getTime() - Date.now();
      setLeft(Math.max(0, Math.floor(ms / 1000)));
      if (ms <= 0) setStage("expired");
    }, 1000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [stage, session]);

  async function start() {
    if (clean.length !== 8) {
      setError("Утасны дугаар 8 оронтой байна");
      return;
    }
    setError("");
    setStage("starting");
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (purpose === "phone") {
        const { data } = await supabase.auth.getSession();
        if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
      }
      const r = await fetch("/api/phone-verify", {
        method: "POST",
        headers,
        body: JSON.stringify({ phone: clean, purpose, role }),
      });
      const d = await r.json().catch(() => ({}));
      if (d.code === "NOT_READY") {
        setStage("idle");
        onVerified("skip");
        return;
      }
      if (!r.ok || !d.ok) {
        setError(d.error || "Алдаа гарлаа");
        setStage("idle");
        return;
      }
      setSession(d);
      setOpened(false);
      setLeft(Math.max(0, Math.floor((new Date(d.expiresAt).getTime() - Date.now()) / 1000)));
      setStage("pending");
    } catch {
      setError("Сүлжээний алдаа. Дахин оролдоно уу");
      setStage("idle");
    }
  }

  function reset() {
    setSession(null);
    setStage("idle");
    setError("");
    onVerified(null);
  }

  const locked = stage !== "idle";
  const smsHref = session ? `sms:${session.shortcode}${ios ? "&" : "?"}body=${encodeURIComponent(session.code)}` : "#";
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  const editable = stage === "idle" || stage === "starting";
  return (
    <div className="space-y-3">
      <Field label="Утасны дугаар" error={error}>
        {(id) => (
          <div className="flex gap-2">
            <div className={`flex-1 min-w-0 rounded-[12px] ${editable && !lockPhone && clean.length !== 8 ? "hv-next hv-next-field" : ""}`}>
              <input
                id={id}
                value={phone}
                readOnly={locked || lockPhone}
                inputMode="numeric"
                autoComplete="tel"
                maxLength={12}
                placeholder="99000000"
                onChange={(e) => onPhone?.(e.target.value.replace(/\D/g, "").slice(0, 8))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && stage === "idle") {
                    e.preventDefault();
                    void start();
                  }
                }}
                className={`${fieldCls} tabular`}
              />
            </div>
            {editable ? (
              <button type="button" onClick={() => void start()} disabled={stage === "starting" || clean.length !== 8} className={`${sideBtn} bg-primary text-primary-foreground hv-next`}>
                {stage === "starting" ? <Loader2 className="w-4 h-4 animate-spin" aria-label="Түр хүлээнэ үү" /> : "Баталгаажуулах"}
              </button>
            ) : stage === "verified" && lockPhone ? null : (
              <button type="button" onClick={reset} className={`${sideBtn} bg-secondary text-primary`}>{lockPhone ? "Цуцлах" : "Солих"}</button>
            )}
          </div>
        )}
      </Field>

      {stage === "pending" && session && (
        <div className="space-y-3" aria-live="polite">
          <OrderCard>
            {session.mock && <OrderNotice>Туршилтын горим: SMS илгээхгүйгээр хэдэн секундэд баталгаажна.</OrderNotice>}
            <OrderRow n={1} state="next" label={<>Энэ кодыг <b className="text-foreground tabular">{session.shortcode}</b> руу илгээнэ</>}>
              <input
                readOnly
                value={session.code}
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="Илгээх код"
                className="block w-full bg-transparent border-0 p-0 text-[30px] leading-[38px] font-bold tracking-[0.14em] tabular focus:outline-none"
              />
            </OrderRow>
            <OrderRow n={2} label="Энэ дугаартай утаснаасаа" sub="2 SIM-тэй бол тэр SIM-ээр илгээнэ. SMS-ийн үнэ 150 ₮."><span className="tabular">{clean}</span></OrderRow>
            <OrderNotice icon={<Loader2 className="shrink-0 w-[18px] h-[18px] animate-spin" aria-hidden />} title={<>SMS хүлээж байна · <span className="tabular">{mmss}</span></>}>
              Илгээсний дараа энэ дэлгэц өөрөө үргэлжилнэ.
            </OrderNotice>
          </OrderCard>
          <a href={smsHref} onClick={() => setOpened(true)} className={`${mainBtn} ${opened ? "" : "hv-next"}`}><MessageSquare className="w-[18px] h-[18px]" /> SMS бичих</a>
        </div>
      )}

      {stage === "verified" && (
        <p role="status" className="flex items-center gap-2.5 rounded-[14px] bg-secondary text-primary px-3 py-2.5 text-[13px] leading-[17px] font-bold">
          <span className="shrink-0 w-[22px] h-[22px] rounded-full bg-primary text-primary-foreground flex items-center justify-center"><FlowIcon name="checkSmall" /></span>
          Утасны дугаар баталгаажлаа
        </p>
      )}

      {stage === "expired" && (
        <div className="flex items-center justify-between gap-3 rounded-[14px] bg-secondary pl-3 pr-1.5 py-1.5">
          <p className="text-[13px] leading-[17px] font-medium">Кодын хугацаа дууссан.</p>
          <button type="button" onClick={reset} className={`${softBtn} bg-card hv-next`}>Шинэ код авах</button>
        </div>
      )}
    </div>
  );
}

/** Нэвтэрсний дараах хаалт. purpose phone, баталгаажмагц onDone. */
export function PhoneGate({
  phone,
  onDone,
  onLogout,
  onBack,
  title = "Утасны дугаараа баталгаажуулна уу",
  body = "Захиалга, хүргэлт таны дугаар дээр очно. Нэг удаа баталгаажуулна.",
}: {
  phone: string;
  onDone: (phone: string) => void;
  onLogout: () => void;
  /** Дараа баталгаажуулж болох үед: өмнөх дэлгэц рүү буцна */
  onBack?: () => void;
  title?: string;
  body?: string;
}) {
  const { value, setValue, error, saving, round, save } = usePhoneSave(phone, onDone, true);
  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] max-w-[440px] mx-auto w-full">
      <div className="h-[50px] flex items-center gap-3">
        {onBack && <button type="button" onClick={onBack} aria-label="Буцах" className={roundBtn}><ArrowLeft className="w-5 h-5" /></button>}
        <Logo size="sm" />
      </div>
      <h1 className={`${titleCls} mt-4`}>{title}</h1>
      <p className="text-[14px] leading-[20px] text-muted-foreground mt-2 mb-6">{body}</p>
      <PhoneVerify key={round} purpose="phone" phone={value} onPhone={setValue} onVerified={(id) => void save(id)} />
      <SaveNote saving={saving} error={error} />
      {!onBack && <button type="button" onClick={onLogout} className={`${quietBtn} mt-auto`}>Гарах</button>}
    </div>
  );
}

/** Профайл, баримтын "Утас" мөр: баталгаажсан эсэх, дугаар солих. null = багана хараахан байхгүй */
export function PhoneManage({ phone, verified, onChanged }: { phone: string; verified: boolean | null; onChanged?: (phone: string) => void }) {
  const [open, setOpen] = useState(false);
  const { value, setValue, error, saving, round, save } = usePhoneSave(phone, (p) => { setOpen(false); onChanged?.(p); });
  return (
    <>
      <MenuRow
        icon={Smartphone}
        label={<span className="tabular">{phone}</span>}
        sub={verified === null ? "Утасны дугаар" : verified ? "Баталгаажсан дугаар" : "Дугаар баталгаажаагүй"}
        right={verified !== null && onChanged && (
          <button type="button" onClick={() => { setValue(normalizePhone(phone)); setOpen(true); }} className={`${softBtn} ${verified ? "" : "hv-next"}`}>{verified ? "Солих" : "Баталгаажуулах"}</button>
        )}
      />
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={verified ? "Утасны дугаар солих" : "Дугаараа баталгаажуулах"}
        subtitle={verified ? "Шинэ дугаараа бичээд тэр утаснаасаа SMS илгээнэ. Дараа нь шинэ дугаараараа нэвтэрнэ." : "Дугаараа шалгаад тэр утаснаасаа SMS илгээнэ."}
      >
        <PhoneVerify key={round} purpose="phone" phone={value} onPhone={setValue} onVerified={(id) => void save(id)} />
        <SaveNote saving={saving} error={error} />
      </Sheet>
    </>
  );
}

/** Баталгаажсан дугаарыг бүртгэлд хадгална */
function usePhoneSave(phone: string, onDone: (phone: string) => void, skippable = false) {
  const [value, setValue] = useState(normalizePhone(phone));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [round, setRound] = useState(0);
  async function save(id: string | null) {
    if (!id) return;
    if (id === "skip") {
      if (skippable) onDone(normalizePhone(value));
      else setError("SMS баталгаажуулалт түр ажиллахгүй байна. Дараа дахин оролдоно уу.");
      return;
    }
    setSaving(true);
    setError("");
    const r = await authSetPhone(normalizePhone(value), id);
    setSaving(false);
    if (!r.ok) {
      setError(r.error || "Холболтын алдаа гарлаа");
      setRound((n) => n + 1);
      return;
    }
    onDone(r.phone || normalizePhone(value));
  }
  return { value, setValue, error, saving, round, save };
}

function SaveNote({ saving, error }: { saving: boolean; error: string }) {
  if (saving) return <p role="status" className="mt-3 text-[13px] leading-[18px] text-muted-foreground">Хадгалж байна</p>;
  return error ? <p role="alert" className="mt-3 text-[13px] leading-[18px] font-medium text-destructive">{error}</p> : null;
}
