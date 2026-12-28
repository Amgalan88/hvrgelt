import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import { MessageSquareHeart, RotateCcw, Star } from "lucide-react";
import { Field, fieldCls } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { MenuRow } from "../shared/Menu";
import { OrderCard, OrderRow, mainBtn, titleCls } from "../shared/OrderCard";
import { Sheet } from "../shared/Sheet";
import type { Order } from "../shared/types";

interface DeliveredCelebrationProps {
  order: Order;
  userPhone: string;
  onRate: (orderId: string, score: number, comment?: string) => Promise<void>;
  onFeedback: (data: { phone: string; message: string; orderId?: string }) => Promise<void>;
  onDone: () => void;
  onRepeat: () => void;
}

/**
 * Хүргэгдсэний дараах дэлгэц: баяр хүргэе, 5 одоор үнэлэх, санал үлдээх.
 *
 * Хүргэгчийн зураг: public/mascot.png (AI-аар зурсан манай хувцастай
 * ажилчин) байвал түүнийг, үгүй бол public/mascot.svg-г харуулна.
 */
export function DeliveredCelebration({ order, userPhone, onRate, onFeedback, onDone, onRepeat }: DeliveredCelebrationProps) {
  const [score, setScore] = useState(0);
  const [hover, setHover] = useState(0);
  const [rated, setRated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rateError, setRateError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [phone, setPhone] = useState(userPhone);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [mascot, setMascot] = useState("/mascot.png");
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["#205740", "#ddfc8e", "#ffb01f", "#12a150", "#ffffff"];
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.35 }, colors });
    const t = setTimeout(() => confetti({ particleCount: 50, spread: 100, origin: { y: 0.3 }, colors }), 350);
    return () => clearTimeout(t);
  }, []);

  async function pick(n: number) {
    if (saving || rated) return;
    setScore(n);
    setSaving(true);
    setRateError("");
    try {
      await onRate(order.id, n);
      setRated(true);
    } catch {
      setScore(0);
      setRateError("Үнэлгээ хадгалж чадсангүй. Дахин дарна уу.");
    } finally {
      setSaving(false);
    }
  }

  async function send() {
    if (sending) return;
    if (message.trim().length < 3) {
      setError("Саналаа бичнэ үү.");
      return;
    }
    setSending(true);
    setError("");
    try {
      await onFeedback({ phone, message, orderId: order.id });
      setSent(true);
      setShowForm(false);
    } catch {
      setError("Илгээхэд алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setSending(false);
    }
  }

  const shown = hover || score;
  return (
    <div className="space-y-[9px]">
      <div className="rounded-[18px] bg-secondary flex justify-center pt-3">
        <motion.img
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", damping: 18, stiffness: 240 }}
          src={mascot}
          onError={() => setMascot("/mascot.svg")}
          alt=""
          className="h-[132px] object-contain"
        />
      </div>
      <h1 className={`${titleCls} pb-0.5`}>Хүргэгдлээ. Баярлалаа!</h1>

      <OrderCard>
        <div className="px-3 py-3 space-y-2">
          <p className="text-[14px] leading-[18px] font-bold">{rated ? "Үнэлгээ хадгалагдлаа. Баярлалаа!" : order.courierName ? `${order.courierName} хэр хүргэв?` : "Хүргэлт хэр байв?"}</p>
          <div className={`inline-flex rounded-[14px] ${rated || saving ? "" : "hv-next"}`} role="group" aria-label="Үнэлгээ">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => pick(n)}
                onMouseEnter={() => !rated && setHover(n)}
                onMouseLeave={() => setHover(0)}
                disabled={rated || saving}
                aria-label={`${n} од`}
                aria-pressed={score === n}
                className="w-12 h-12 flex items-center justify-center disabled:cursor-default"
              >
                <Star className={`w-8 h-8 transition-colors ${n <= shown ? "fill-primary text-primary" : "text-[var(--field-border)]"}`} strokeWidth={1.8} />
              </button>
            ))}
          </div>
          {rateError && <p role="alert" className="text-[12px] leading-[16px] font-medium text-destructive">{rateError}</p>}
        </div>
        <OrderRow label="Таны хаяг">{order.toDetail || order.toAddress}</OrderRow>
        <MenuRow icon={MessageSquareHeart} label={sent ? "Саналыг тань хүлээн авлаа" : "Санал хүсэлт үлдээх"} sub={sent ? "Баярлалаа" : "Юуг сайжруулах вэ?"} onClick={sent ? undefined : () => setShowForm(true)} />
        <MenuRow icon={RotateCcw} label="Дахин захиалах" sub="Ижил хаяг, ачаагаар" onClick={onRepeat} />
      </OrderCard>

      <button type="button" onClick={onDone} className={`${mainBtn} ${rated ? "hv-next" : ""}`}>Дуусгах <FlowIcon name="check" /></button>

      <Sheet
        open={showForm}
        onClose={() => setShowForm(false)}
        title="Санал хүсэлт"
        subtitle="Юу таалагдсан, юуг сайжруулах вэ?"
        footer={<button type="button" onClick={send} disabled={sending} className={`${mainBtn} ${message.trim().length >= 3 ? "hv-next" : ""}`}>{sending ? "Илгээж байна" : "Илгээх"}</button>}
      >
        <Field label="Таны санал" error={error}>
          {(id) => <textarea id={id} value={message} onChange={(e) => { setMessage(e.target.value); setError(""); }} rows={4} className={`${fieldCls} resize-none`} />}
        </Field>
        <Field label="Утасны дугаар" hint="Шаардлагатай бол бид эргэж холбогдоно.">
          {(id) => <input id={id} value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" className={fieldCls} />}
        </Field>
      </Sheet>
    </div>
  );
}
