import { useEffect, useState } from "react";
import { Loader2, Phone } from "lucide-react";
import { PHONES } from "../../lib/contact";
import { DeliveryTimer, PayBar } from "../shared/PayBar";
import { OrderCard, OrderNotice, OrderRow, darkBtn, mainBtn, softBtn } from "../shared/OrderCard";
import { Sheet } from "../shared/Sheet";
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
  /** Төлбөрийн хуудсыг нэг удаа нээсэн */
  const [opened, setOpened] = useState(false);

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
  const link = online && !intent.banks?.length ? intent.checkoutUrl : undefined;
  // Төлбөрийн хуудас нээсний дараа дараагийн товч нь "Төлсөн, шалгах"
  const checkNext = online && (opened || !link);
  return (
    <div className="space-y-[9px]">
      <PayBar amount={order.price} aside={{ label: "Хүргэлтийн цаг", value: <DeliveryTimer /> }}>
        {loading ? (
          <button type="button" disabled className={mainBtn}><Loader2 className="w-5 h-5 animate-spin" /> Нэхэмжлэх үүсгэж байна</button>
        ) : link ? (
          <a href={link} target="_blank" rel="noreferrer" onClick={() => setOpened(true)} className={`${mainBtn} ${opened ? "" : "hv-next"}`}>{opened ? "Төлбөрийн хуудсыг дахин нээх" : "Төлбөр төлөх"}</a>
        ) : !online ? (
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className={`${mainBtn} hv-next`}>Дахин оролдох</button>
        ) : null}
        {online && (
          <button type="button" onClick={checkQpay} disabled={confirming || !intent.paymentId} className={`${darkBtn} w-full ${checkNext ? "hv-next" : ""}`}>
            {confirming && <Loader2 className="w-4 h-4 animate-spin" />} Төлсөн, шалгах
          </button>
        )}
      </PayBar>

      {checkMsg && <p className="rounded-[14px] bg-secondary text-primary px-3 py-2.5 text-[13px] leading-[18px] font-semibold" role="status">{checkMsg}</p>}

      {online && (qrSrc || !!intent.banks?.length) && (
        <OrderCard>
          {intent.test && <OrderNotice>Туршилтын горим: жинхэнэ мөнгө шилжихгүй.</OrderNotice>}
          {!!intent.banks?.length && (
            <div className="px-3 py-3">
              <p className="text-[14px] leading-[18px] font-bold">Банкны апп-аа сонгоно уу</p>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {intent.banks.map((b) => (
                  <button key={b.name} type="button" onClick={() => openBank(b)} className="flex flex-col items-center gap-1.5 rounded-[12px] p-1.5 hover:bg-secondary transition-colors">
                    {b.logo
                      ? <img src={b.logo} alt="" className="w-11 h-11 rounded-[12px] object-cover" />
                      : <span className="w-11 h-11 rounded-[12px] bg-secondary text-primary flex items-center justify-center text-[15px] font-bold">{b.name.slice(0, 1)}</span>}
                    <span className="text-[12px] leading-[15px] font-medium text-center line-clamp-2">{b.name.replace(" банк", "")}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {qrSrc && (
            <div className="px-3 py-3 text-center">
              <p className="text-[13px] leading-[17px] font-semibold">Эсвэл өөр утаснаас QR уншуулна</p>
              <img src={qrSrc} alt="Төлбөрийн QR" className="mt-2 w-48 h-48 mx-auto rounded-[12px] bg-white p-2 border border-border" />
              {intent.invoiceId && <p className="mt-1.5 text-[12px] leading-[16px] text-muted-foreground">Нэхэмжлэх {intent.invoiceId}</p>}
            </div>
          )}
        </OrderCard>
      )}

      {!loading && !online && (
        <OrderCard>
          <OrderRow label="Онлайн төлбөр түр ажиллахгүй байна" action={<a href={`tel:${PHONES[0].tel}`} className={softBtn}><Phone className="w-4 h-4" /> Залгах</a>}>
            <span className="text-[13px] leading-[18px] font-medium">
              {intent?.error && intent.error !== "Онлайн төлбөр түр ажиллахгүй байна." ? `${intent.error} ` : ""}
              Дахин оролдоно уу. Яаралтай бол оператор {PHONES[0].label} руу залгаарай.
            </span>
          </OrderRow>
        </OrderCard>
      )}

      {/* Туршилтын банкны апп: жинхэнэ QPay-д энэ хэсэг банкны апп өөрөө болно */}
      <TestBankSheet bank={testBank} amount={order.price} invoiceId={intent?.invoiceId} onClose={() => setTestBank(null)} onPay={() => onPaid("qpay-туршилт")} />
    </div>
  );
}

function TestBankSheet({ bank, amount, invoiceId, onClose, onPay }: { bank: QpayBank | null; amount: number; invoiceId?: string; onClose: () => void; onPay: () => void | Promise<void> }) {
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
    <Sheet
      open={!!bank}
      onClose={() => { if (step === "confirm") onClose(); }}
      z={110}
      title={step === "done" ? "Төлбөр амжилттай" : "Туршилтын банк"}
      subtitle="Жинхэнэ мөнгө шилжихгүй, зөвхөн урсгал турших зориулалттай"
      footer={
        <button type="button" onClick={pay} disabled={step !== "confirm"} className={`${mainBtn} hv-next`}>
          {step === "paying" ? <><Loader2 className="w-4 h-4 animate-spin" /> Гүйлгээ хийж байна</> : step === "done" ? "Төлөгдлөө ✓" : `${amount.toLocaleString()} ₮ төлөх`}
        </button>
      }
    >
      <OrderCard>
        <OrderRow label="Банк">{bank?.name}</OrderRow>
        <OrderRow label="Хүлээн авагч">Дархан хүргэлт</OrderRow>
        {invoiceId && <OrderRow label="Нэхэмжлэх">{invoiceId}</OrderRow>}
      </OrderCard>
    </Sheet>
  );
}
