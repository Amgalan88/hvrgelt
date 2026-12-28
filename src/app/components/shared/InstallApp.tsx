import { useState } from "react";
import { Download, Share, SquarePlus, Check } from "lucide-react";
import { useInstall } from "../../lib/install";
import { MenuRow } from "./Menu";
import { OrderCard, RowNumber, mainBtn, softBtn } from "./OrderCard";
import { Sheet } from "./Sheet";

interface InstallButtonProps {
  /** hero: харанхуй дэвсгэр дээр, card: апп доторх мөр, soft: мөрийн баруун талын товч */
  variant?: "hero" | "card" | "soft";
  className?: string;
}

/**
 * "Апп суулгах" товч. Суулгасан эсвэл энэ хөтөч суулгах боломжгүй бол
 * юу ч харуулахгүй. iPhone дээр алхам алхмын заавар нээгдэнэ.
 */
export function InstallButton({ variant = "soft", className = "" }: InstallButtonProps) {
  const { mode, install } = useInstall();
  const [iosOpen, setIosOpen] = useState(false);
  if (mode === "installed" || mode === "unavailable") return null;

  const onClick = () => (mode === "ios" ? setIosOpen(true) : void install());

  return (
    <>
      {variant === "hero" && (
        <button
          onClick={onClick}
          className={`inline-flex items-center min-h-11 gap-1.5 text-sm font-semibold text-white/85 hover:text-white underline-offset-4 hover:underline ${className}`}
        >
          <Download className="w-4 h-4" /> Апп суулгах
        </button>
      )}
      {variant === "soft" && <button type="button" onClick={onClick} className={`${softBtn} ${className}`}>Суулгах</button>}
      {variant === "card" && (
        <OrderCard>
          <MenuRow icon={Download} label="Апп суулгах" sub="Нүүр дэлгэцээсээ шууд нээж, мэдэгдэл авна" onClick={onClick} />
        </OrderCard>
      )}
      <IosInstallSheet open={iosOpen} onClose={() => setIosOpen(false)} />
    </>
  );
}

/** iPhone/iPad: Safari-д суулгах товч байдаггүй тул заавар */
export function IosInstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const steps = [
    { icon: Share, text: <>Хөтчийн доод (эсвэл дээд) талын <b>Хуваалцах</b> товчийг дарна</> },
    { icon: SquarePlus, text: <><b>Нүүр дэлгэцэнд нэмэх</b> (Add to Home Screen)-ийг сонгоно</> },
    { icon: Check, text: <>Баруун дээд буланд <b>Нэмэх</b> дарна</> },
  ];
  return (
    <Sheet open={open} onClose={onClose} z={120} title="iPhone-д суулгах" subtitle="30 секунд л болно" footer={<button type="button" onClick={onClose} className={mainBtn}>Ойлголоо</button>}>
      <OrderCard>
        {steps.map(({ icon: Icon, text }, i) => (
          <div key={i} className="flex items-center gap-2.5 px-3 py-3">
            <RowNumber n={i + 1} />
            <p className="flex-1 text-[14px] leading-[20px]">{text}</p>
            <Icon className="w-5 h-5 text-primary shrink-0" />
          </div>
        ))}
      </OrderCard>
      <p className="text-[12px] leading-[17px] text-muted-foreground">
        Дараа нь нүүр дэлгэц дээрх «Дархан хүргэлт» дүрсээр нээгээрэй. iPhone дээр захиалгын мэдэгдэл зөвхөн суулгасан апп-д ирдэг.
      </p>
    </Sheet>
  );
}
