import { Loader2, MapPin, PackageCheck } from "lucide-react";
import { BottomBar } from "../shared/Bars";
import { NotifyCard } from "../shared/NotifyCard";
import { OrderCard, OrderNotice, OrderRow, darkBtn, mainBtn, softBtn, titleCls } from "../shared/OrderCard";
import { OrderScene } from "../shared/OrderScene";
import { PayBar } from "../shared/PayBar";
import type { SharingState } from "./useLocationSharing";

const LOCATION: Record<Exclude<SharingState, "off">, string> = {
  on: "Байршил илгээж байна",
  starting: "Байршил тодорхойлж байна",
  denied: "Хөтчийн тохиргооноос байршлын зөвшөөрөл өгнө үү",
  unsupported: "Энэ төхөөрөмж байршил илгээх боломжгүй",
  error: "GPS асаалттай эсэхээ шалгана уу",
};

/** Байршил илгээж буй эсэх. Болохгүй үед яг яахыг хэлнэ */
export function LocationRow({ state, onRetry }: { state: SharingState; onRetry: () => void }) {
  if (state === "off") return null;
  const broken = state === "denied" || state === "error";
  return (
    <OrderRow
      n={<MapPin className="w-3.5 h-3.5" strokeWidth={2.2} />}
      label="Таны байршил"
      state={broken ? "next" : undefined}
      sub={state === "on" ? "Апп-аа нээлттэй байлгаарай" : undefined}
      action={broken && <button type="button" onClick={onRetry} className={`${softBtn} hv-next`}>Дахин шалгах</button>}
    >
      {LOCATION[state]}
    </OrderRow>
  );
}

/** Хийх хүргэлтгүй үе: амарч байна эсвэл санал хүлээж байна */
export function CourierIdle({
  online, firstTime, finished, toggling, onToggle, unverifiedPhone, onVerifyPhone, sharing, notifyId, todayCount, todayIncome,
}: {
  online: boolean;
  /** Баталгаажсанаас хойш ажилд гарч үзээгүй */
  firstTime: boolean;
  /** Сая дуусгасан хүргэлтийн орлого */
  finished: number | null;
  toggling: boolean;
  onToggle: () => void;
  unverifiedPhone: boolean;
  onVerifyPhone: () => void;
  sharing: { state: SharingState; retry: () => void } | null;
  /** Мэдэгдэл санал болгох хүргэгч */
  notifyId: string | null;
  todayCount: number;
  todayIncome: number;
}) {
  const locationBroken = sharing?.state === "denied" || sharing?.state === "error";
  return (
    <>
      <OrderScene kind={online ? "dropoff" : "pickup"} />
      <h1 className={`${titleCls} pb-0.5`} aria-live="polite">
        {online ? "Захиалга хүлээж байна" : firstTime ? "Та баталгаажлаа!" : "Ажилд гарна уу"}
      </h1>
      <OrderCard>
        {finished != null && <OrderNotice title="Хүргэлт дууслаа">{finished.toLocaleString()} ₮ таны орлогод нэмэгдлээ.</OrderNotice>}
        {online
          ? <OrderNotice title="Та ажилд гарсан">Хүлээхэд болно. Ойр захиалга гармагц утас дуугарч, энд гарч ирнэ.</OrderNotice>
          : <OrderNotice title={unverifiedPhone ? "Утас баталгаажаагүй" : "Одоо амарч байна"}>{unverifiedPhone ? "Захиалга авахын тулд дугаараа нэг удаа баталгаажуулна." : "Ажилд гарсан үед л ойр захиалгын санал ирнэ."}</OrderNotice>}
        {online && sharing && <LocationRow state={sharing.state} onRetry={sharing.retry} />}
        <OrderRow n={<PackageCheck className="w-3.5 h-3.5" strokeWidth={2.2} />} label="Өнөөдөр хүргэсэн">{todayCount} хүргэлт</OrderRow>
      </OrderCard>
      {notifyId && <NotifyCard role="courier" userId={notifyId} hint={online && !locationBroken} />}
      <BottomBar dark above>
        <PayBar flush label="Өнөөдрийн орлого" amount={todayIncome} fallback="0 ₮">
          {online ? (
            <button type="button" onClick={onToggle} disabled={toggling} className={`${darkBtn} w-full`}>{toggling ? <Loader2 className="w-5 h-5 animate-spin" /> : "Амрах"}</button>
          ) : (
            <button type="button" onClick={unverifiedPhone ? onVerifyPhone : onToggle} disabled={toggling} className={`${mainBtn} hv-next`}>
              {toggling ? <Loader2 className="w-5 h-5 animate-spin" /> : unverifiedPhone ? "Утсаа баталгаажуулах" : "Ажилд гарах"}
            </button>
          )}
        </PayBar>
      </BottomBar>
    </>
  );
}
