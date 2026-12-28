import { useRef, useState } from "react";
import { Camera, AlertTriangle, Zap, Loader2, HandHelping } from "lucide-react";
import { Switch } from "../shared/Field";
import { MenuRow } from "../shared/Menu";
import { OrderCard, softBtn } from "../shared/OrderCard";
import { PhotoZoom } from "../shared/OrderFacts";
import { storePhoto } from "../../lib/photo";

export interface CargoInfo {
  photoUrl?: string;
  /** Хуучин захиалгуудад үлдсэн. Жинг үйлчилгээ (20кг хүртэл/дээш) аль хэдийн хэлдэг тул дахин асуухгүй. */
  weightKg?: number;
  fragile: boolean;
  urgent: boolean;
  /** Гараас гарт — хүргэгч орж авч, оруулж өгнө */
  handToHand?: boolean;
}

interface CargoDetailsProps {
  value: CargoInfo;
  onChange: (next: CargoInfo) => void;
  /** Нэмэлт төлбөрийг товч дээр харуулна (шууд үнэтэй үед) */
  prices?: { handToHand?: number; urgent?: number; fragile?: number };
}

/**
 * Ачааны нэмэлт: гараас гарт, яаралтай, хэврэг, зураг.
 * Бүгд заавал биш, унтраалгаар асаана.
 */
export function CargoDetails({ value, onChange, prices }: CargoDetailsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function pickPhoto(file?: File) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const url = await storePhoto(file);
      onChange({ ...value, photoUrl: url });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Зураг хавсаргахад алдаа гарлаа.");
    } finally {
      setUploading(false);
    }
  }

  const extras: { key: "handToHand" | "urgent" | "fragile"; label: string; sub: string; icon: typeof Zap }[] = [
    { key: "handToHand", label: "Гараас гарт", sub: "Орж авч, оруулж өгнө", icon: HandHelping },
    { key: "urgent", label: "Яаралтай", sub: "20 минутын дотор", icon: Zap },
    { key: "fragile", label: "Хэврэг", sub: "Болгоомжтой зөөнө", icon: AlertTriangle },
  ];

  return (
    <div className="space-y-1.5">
      <p className="text-[13px] leading-[17px] font-bold">Нэмэлт</p>
      <OrderCard>
        {extras.map((x) => (
          <MenuRow
            key={x.key}
            icon={x.icon}
            label={x.label}
            sub={prices?.[x.key] ? `${x.sub} · +${prices[x.key]!.toLocaleString()} ₮` : x.sub}
            right={<Switch on={!!value[x.key]} onChange={(on) => onChange({ ...value, [x.key]: on })} label={x.label} />}
          />
        ))}
        <MenuRow
          icon={Camera}
          label="Ачааны зураг"
          sub={error ? <span className="text-destructive">{error}</span> : value.photoUrl ? "Хавсаргасан" : "Заавал биш"}
          right={value.photoUrl ? (
            <>
              <PhotoZoom src={value.photoUrl} alt="Ачааны зураг" className="w-11 h-11 rounded-[10px]" />
              <button type="button" onClick={() => onChange({ ...value, photoUrl: undefined })} className={softBtn}>Арилгах</button>
            </>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className={`${softBtn} min-w-[72px]`}>{uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Авах"}</button>
          )}
        />
      </OrderCard>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pickPhoto(e.target.files?.[0])} />
    </div>
  );
}
