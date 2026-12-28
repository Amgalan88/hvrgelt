import { useEffect, useState } from "react";
import { Bell, Copy, Check, Download, MoreHorizontal, Zap } from "lucide-react";
import { isInAppBrowser, useInstall } from "../../lib/install";
import { IosInstallSheet } from "./InstallApp";
import { MenuRow } from "./Menu";
import { OrderCard, OrderNotice, mainBtn, subBtn } from "./OrderCard";
import { Sheet } from "./Sheet";

type Role = "customer" | "courier" | "operator" | "partner" | "superadmin";

const COPY: Record<Role, string> = {
  customer: "Нүүр дэлгэцээсээ нэг товшоод захиална. Хүргэгч хаана явааг мэдэгдлээр авна.",
  courier: "Апп хаалттай байсан ч ойр захиалгын санал дуут дохиотой ирнэ — санал алгасахгүй.",
  operator: "Шинэ захиалга ирэхэд апп хаалттай байсан ч мэдэгдэл ирнэ.",
  partner: "Захиалгаа нүүр дэлгэцээсээ шууд нээж харна.",
  superadmin: "Шинэ хүргэгч шалгалт хүлээж байвал мэдэгдэл ирнэ.",
};

const DISMISS_KEY = "hvrgelt_install_asked_at";
/** "Дараа" дарсан бол хэд хоногийн дараа дахин асуух */
const ASK_AGAIN_MS = 3 * 24 * 3600_000;

function recentlyAsked(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return Date.now() - at < ASK_AGAIN_MS;
  } catch {
    return true;
  }
}

/**
 * Нэвтэрсний дараа апп суулгаагүй бол нэг удаа асууна.
 *  • Android, компьютер (Chrome, Edge) — "Суулгах" дармагц системийн цонх
 *  • iPhone (Safari) — "Нүүр дэлгэцэнд нэмэх" заавар
 *  • Facebook, Messenger, Instagram доторх хөтөч — суулгах боломжгүй тул
 *    жинхэнэ хөтчөөр нээх заавар
 * Суулгасан, эсвэл сүүлийн 3 хоногт асуусан бол харуулахгүй.
 */
export function InstallPrompt({ role }: { role: Role }) {
  const { mode, install } = useInstall();
  const inApp = isInAppBrowser();
  const [open, setOpen] = useState(false);
  const [iosOpen, setIosOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const canOffer = mode === "prompt" || mode === "ios" || (inApp && mode !== "installed");

  // Нэвтэрмэгц шууд биш — дэлгэц ачаалсны дараа
  useEffect(() => {
    if (!canOffer || recentlyAsked()) return;
    const t = setTimeout(() => setOpen(true), 1500);
    return () => clearTimeout(t);
  }, [canOffer]);

  function later() {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* хадгалах боломжгүй */ }
    setOpen(false);
  }

  async function onInstall() {
    if (mode === "ios") {
      setOpen(false);
      setIosOpen(true);
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* noop */ }
      return;
    }
    const ok = await install();
    if (!ok) later();
    else setOpen(false);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
    } catch {
      /* хуулах боломжгүй — заавраас гараар нээнэ */
    }
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={later}
        z={115}
        title="Апп-аа суулгах уу?"
        subtitle={COPY[role]}
        footer={
          <div className="flex gap-2">
            <button type="button" onClick={later} className={subBtn}>Дараа</button>
            {inApp ? (
              <button type="button" onClick={() => void copyLink()} className={mainBtn}>
                {copied ? <><Check className="w-5 h-5" /> Хуулагдлаа</> : <><Copy className="w-5 h-5" /> Хаягийг хуулах</>}
              </button>
            ) : (
              <button type="button" onClick={() => void onInstall()} className={mainBtn}><Download className="w-5 h-5" /> Суулгах</button>
            )}
          </div>
        }
      >
        {inApp ? (
          <OrderCard>
            <OrderNotice title="Энэ хөтчөөс суулгах боломжгүй">
              {copied
                ? "Chrome эсвэл Safari-гаа нээгээд хаягаа наана уу."
                : <>Баруун дээд буланд <MoreHorizontal className="inline w-4 h-4 -mt-0.5" /> дараад «Хөтчөөр нээх» (Open in browser)-ийг сонгоно уу.</>}
            </OrderNotice>
          </OrderCard>
        ) : (
          <OrderCard>
            <MenuRow icon={Zap} label="Нүүр дэлгэцээс шууд нээгдэнэ" />
            <MenuRow icon={Bell} label="Апп хаалттай байсан ч мэдэгдэл ирнэ" />
          </OrderCard>
        )}
      </Sheet>
      <IosInstallSheet open={iosOpen} onClose={() => setIosOpen(false)} />
    </>
  );
}
