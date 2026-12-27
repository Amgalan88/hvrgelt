import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, CheckCircle, FlaskConical, X } from "lucide-react";
import { PHONES } from "../../lib/contact";
import { DeliveryTimer, PayBar } from "../shared/PayBar";
import { OrderCard, OrderRow, mainBtn, softBtn } from "../shared/OrderCard";
import type { Order } from "../shared/types";
import type { PaymentIntent } from "../shared/store";
import type { QpayBank } from "../../lib/mockQpay";

interface PaymentPanelProps {
  order: Order;
  bankInfo: string;
  createPayment: (orderId: string, amount: number, opts?: { test?: boolean }) => Promise<PaymentIntent>;
  /** Сервер дээр төлбөр орсон эсэхийг шалгана — true бол төлөгдсөн */
  checkPayment: (paymentId: string, opts?: { test?: boolean }) => Promise<boolean>;
  /** Туршилтын QPay (жинхэнэ мөнгө шилжихгүй) */
  test?: boolean;
  onPaid: (method: string) => void;
}

/**
 * Үнэ батлагдсаны дараах төлбөрийн алхам.
 *
 * - Byl / QPay: api/payments.ts (Vercel) нэхэмжлэх үүсгэж url эсвэл QR
 *   буцаана. Төлбөрийг Byl webhook, эсвэл сервер провайдероос лавлаж баталгаажуулна.
 * - Туршилтын QPay (test): бүтэц нь жинхэнэтэй ижил, банкны апп-ын оронд
 *   туршилтын цонх нээгдэнэ.
 * - Дансаар шилжүүлэх горим хаалттай: онлайн төлбөр үүсгэж чадахгүй бол
 *   дахин оролдох, эсвэл оператортой холбогдохыг санал болгоно.
 */
export function PaymentPanel({ order, createPayment, checkPayment, test = false, onPaid }: PaymentPanelProps) {
  const [intent, setIntent] = useState<PaymentIntent | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [checkMsg, setCheckMsg] = useState("");
  const [testBank, setTestBank] = useState<QpayBank | null>(null);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    createPayment(order.id, order.price, { test })
      .then((r) => alive && setIntent(r))
      .catch(() => alive && setIntent({ provider: "unavailable", manual: true }))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // Захиалга бүрт нэг л удаа нэхэмжлэх үүсгэнэ (сервер хуучныг дахин ашиглана)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id, attempt]);

  /** QPay — төлөгдсөн гэж өөрөө тэмдэглэхгүй, сервер дээр шалгуулна */
  async function checkQpay() {
    if (confirming || !intent?.paymentId) return;
    setConfirming(true);
    setCheckMsg("");
    try {
      const paid = await checkPayment(intent.paymentId, { test: intent.test });
      if (!paid) setCheckMsg("Төлбөр хараахан ороогүй байна. Банкны апп-аар төлсний дараа дахин шалгана уу.");
    } finally {
      setConfirming(false);
    }
  }

  // Төлбөрийн хуудаснаас апп руу буцаж ирэхэд автоматаар шалгана
  useEffect(() => {
    if (!intent || intent.manual || intent.test || !intent.paymentId) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void checkQpay();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent?.paymentId]);

  function openBank(bank: QpayBank) {
    if (intent?.test) setTestBank(bank);
    else window.location.href = bank.link;
  }

  const qrSrc = intent?.qrImage
    ? intent.qrImage.startsWith("data:") ? intent.qrImage : `data:image/png;base64,${intent.qrImage}`
    : null;

  const online = !!intent && !intent.manual;
  return (
    <div className="space-y-3.5">
      <PayBar amount={order.price} aside={{ label: "Хүргэлтийн цаг", value: <DeliveryTimer /> }}>
        {loading ? (
          <button type="button" disabled className={mainBtn}><Loader2 className="w-5 h-5 animate-spin" /> Нэхэмжлэх үүсгэж байна</button>
        ) : online && intent.checkoutUrl && !intent.banks?.length ? (
          <a href={intent.checkoutUrl} target="_blank" rel="noreferrer" className={mainBtn}>Төлбөр төлөх</a>
        ) : !online ? (
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className={mainBtn}>Дахин оролдох</button>
        ) : null}
        {online && (
          <button type="button" onClick={checkQpay} disabled={confirming || !intent.paymentId} className="w-full min-h-11 rounded-[10px] bg-white/12 text-white text-base font-bold inline-flex items-center justify-center gap-2 hover:bg-white/20 transition-colors disabled:opacity-60">
            {confirming && <Loader2 className="w-4 h-4 animate-spin" />} Төлсөн, шалгах
          </button>
        )}
      </PayBar>

      {checkMsg && <p className="text-sm text-amber-600 dark:text-amber-400" role="status">{checkMsg}</p>}

      {online && (qrSrc || !!intent.banks?.length) && (
        <OrderCard>
          {intent.test && <p className="pb-2.5 text-[13px] font-bold text-amber-600 dark:text-amber-400">Туршилтын горим: жинхэнэ мөнгө шилжихгүй.</p>}
          {qrSrc && (
            <div className="py-2.5 first:pt-0 last:pb-0 text-center">
              <img src={qrSrc} alt="Төлбөрийн QR" className="w-48 h-48 mx-auto rounded-[9px] bg-white p-2 border border-border" />
              {intent.invoiceId && <p className="text-[13px] text-muted-foreground mt-1.5">Нэхэмжлэх {intent.invoiceId}</p>}
            </div>
          )}
          {!!intent.banks?.length && (
            <div className="py-2.5 first:pt-0 last:pb-0">
              <p className="text-base font-bold">Банкны апп-аа сонгоно уу</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {intent.banks.map((b) => (
                  <button key={b.name} onClick={() => openBank(b)} className="flex flex-col items-center gap-1.5 rounded-[10px] p-2 hover:bg-secondary transition-colors">
                    {b.logo ? (
                      <img src={b.logo} alt="" className="w-11 h-11 rounded-[10px] object-cover" />
                    ) : (
                      <span className="w-11 h-11 rounded-[10px] bg-secondary flex items-center justify-center text-sm font-bold">{b.name.slice(0, 1)}</span>
                    )}
                    <span className="text-xs leading-tight text-center line-clamp-2">{b.name.replace(" банк", "")}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </OrderCard>
      )}

      {!loading && !online && (
        <OrderCard>
          <OrderRow title="Онлайн төлбөр түр ажиллахгүй байна" action={<a href={`tel:${PHONES[0].tel}`} className={softBtn}>Залгах</a>}>
            <span className="text-sm text-muted-foreground">
              {intent?.error && intent.error !== "Онлайн төлбөр түр ажиллахгүй байна." ? `${intent.error} ` : ""}
              Дахин оролдоно уу. Яаралтай бол оператор {PHONES[0].label} руу залгаарай.
            </span>
          </OrderRow>
        </OrderCard>
      )}

      {/* Туршилтын банкны апп — жинхэнэ QPay-д энэ хэсэг банкны апп өөрөө болно */}
      <TestBankSheet
        bank={testBank}
        amount={order.price}
        invoiceId={intent?.invoiceId}
        onClose={() => setTestBank(null)}
        onPay={() => onPaid("qpay-туршилт")}
      />
    </div>
  );
}

function TestBankSheet({
  bank,
  amount,
  invoiceId,
  onClose,
  onPay,
}: {
  bank: QpayBank | null;
  amount: number;
  invoiceId?: string;
  onClose: () => void;
  onPay: () => void | Promise<void>;
}) {
  const [step, setStep] = useState<"confirm" | "paying" | "done">("confirm");

  useEffect(() => {
    if (bank) setStep("confirm");
  }, [bank]);

  async function pay() {
    setStep("paying");
    // Банкны апп дээр баталгаажуулах хугацааг дуурайна
    await new Promise((r) => setTimeout(r, 1200));
    await onPay();
    setStep("done");
    setTimeout(onClose, 900);
  }

  return (
    <AnimatePresence>
      {bank && (
        <motion.div
          className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={step === "confirm" ? onClose : undefined}
        >
          <motion.div
            className="bg-card w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 pb-7"
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            exit={{ y: 40 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                <FlaskConical className="w-3 h-3" /> ТУРШИЛТЫН БАНК
              </span>
              {step === "confirm" && (
                <button onClick={onClose} aria-label="Хаах" className="text-muted-foreground hover:text-foreground p-1">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {step === "done" ? (
              <div className="text-center py-6">
                <CheckCircle className="w-12 h-12 text-success mx-auto" />
                <p className="text-lg font-bold mt-3">Төлбөр амжилттай</p>
              </div>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">{bank.name}</p>
                <p className="text-3xl font-extrabold mt-1 tabular">₮{amount.toLocaleString()}</p>
                <div className="mt-4 bg-secondary/60 rounded-xl p-3 text-sm space-y-1.5">
                  <div className="flex justify-between"><span className="text-muted-foreground">Хүлээн авагч</span><span className="font-semibold">Дархан хүргэлт</span></div>
                  {invoiceId && <div className="flex justify-between"><span className="text-muted-foreground">Нэхэмжлэх</span><span className="font-mono text-xs">{invoiceId}</span></div>}
                </div>
                <button
                  onClick={pay}
                  disabled={step === "paying"}
                  className="mt-5 w-full bg-primary text-primary-foreground py-4 rounded-2xl font-bold flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {step === "paying" ? <><Loader2 className="w-4 h-4 animate-spin" /> Гүйлгээ хийж байна...</> : "Төлөх"}
                </button>
                <p className="text-sm text-muted-foreground text-center mt-3">Жинхэнэ мөнгө шилжихгүй — зөвхөн урсгал турших зорилготой.</p>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
