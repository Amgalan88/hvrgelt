import { useRef, useState } from "react";
import { Package, Plus, QrCode } from "lucide-react";
import type { Partner } from "../customer/partners";
import { BottomBar, TabBar } from "../shared/Bars";
import { Switch } from "../shared/Field";
import { FlowIcon } from "../shared/FlowIcon";
import { HelpModal, useFirstVisitHelp } from "../shared/HelpGuide";
import { LogoMark } from "../shared/Logo";
import { MenuRow } from "../shared/Menu";
import { OrderCard, RowNumber, mainBtn, quietBtn, titleCls } from "../shared/OrderCard";
import { PhotoZoom } from "../shared/OrderFacts";
import { RowAction } from "../shared/OrderListRow";
import { RoleHeader } from "../shared/RoleHeader";
import { Spinner } from "../shared/Spinner";
import type { PartnerProduct } from "../shared/types";
import { useUser } from "../shared/UserContext";
import { storePhoto } from "../../lib/photo";
import { ProductForm, type ProductData } from "./ProductForm";

const PARTNER_HELP_STEPS = [
  "«Бараа» хэсэгт хүргүүлж болох бараагаа үнэтэй нь нэмнэ.",
  "Бараа дууссан бол унтраана. Захиалагчид харагдахаа болино.",
  "«Төлбөр» хэсэгт дансныхаа QR зургийг байршуулна. Барааны төлбөр шууд танд орно.",
  "Хүргэлтийн төлбөрийг захиалагч тусад нь төлнө.",
];

interface PartnerAppProps {
  partner?: Partner;
  products: PartnerProduct[];
  onAddProduct: (data: Omit<PartnerProduct, "id">) => Promise<void>;
  onUpdateProduct: (id: string, data: Partial<Omit<PartnerProduct, "id" | "partnerId">>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onSaveQr: (url: string) => Promise<void>;
  onLogout: () => void;
}

/**
 * Дэлгүүр, газрын тал: бараагаа үнэтэй нь өөрөө оруулж, барааны төлбөрөө
 * авах QR-аа байршуулна (хүргэлтийн төлбөр тусдаа).
 */
export function PartnerApp({ partner, products, onAddProduct, onUpdateProduct, onDeleteProduct, onSaveQr, onLogout }: PartnerAppProps) {
  const { theme, toggleTheme } = useUser();
  const [tab, setTab] = useState<"products" | "qr">("products");
  const [form, setForm] = useState<{ item?: PartnerProduct } | null>(null);
  const [helpOpen, setHelpOpen] = useFirstVisitHelp("partner", !!partner);
  const [error, setError] = useState("");
  const [qrBusy, setQrBusy] = useState(false);
  const qrRef = useRef<HTMLInputElement>(null);

  if (!partner) {
    return (
      <div className="min-h-dvh bg-background text-foreground flex flex-col items-center justify-center gap-3 px-6 text-center">
        <LogoMark size={48} />
        <h1 className={titleCls}>Газрын мэдээлэл олдсонгүй</h1>
        <p className="max-w-[320px] text-[14px] leading-[20px] text-muted-foreground">Энэ дугаар ямар ч газартай холбогдоогүй байна. Админтай холбогдоно уу.</p>
        <button type="button" onClick={onLogout} className={`${quietBtn} max-w-[320px]`}>Гарах</button>
      </div>
    );
  }

  const inStock = products.filter((p) => p.inStock).length;
  const save = (item: PartnerProduct | undefined, data: ProductData) =>
    item ? onUpdateProduct(item.id, data) : onAddProduct({ partnerId: partner.id, ...data, inStock: true, sort: products.length });

  async function setStock(p: PartnerProduct, on: boolean) {
    setError("");
    try {
      await onUpdateProduct(p.id, { inStock: on });
    } catch {
      setError("Хадгалж чадсангүй. Дахин оролдоно уу.");
    }
  }

  async function pickQr(file?: File) {
    if (!file || qrBusy) return;
    setQrBusy(true);
    setError("");
    try {
      await onSaveQr(await storePhoto(file));
    } catch {
      setError("QR зургаа хадгалж чадсангүй. Дахин оролдоно уу.");
    } finally {
      setQrBusy(false);
    }
  }

  function show(next: "products" | "qr") {
    setTab(next);
    setError("");
    window.scrollTo({ top: 0 });
  }

  // Бараа байхгүй бол бараа, дараа нь QR: дутуу нэг зүйл рүү нь л заана
  const needsQr = products.length > 0 && !partner.paymentQrUrl;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <RoleHeader title={partner.name} subtitle={partner.category} theme={theme} onToggleTheme={toggleTheme} onLogout={onLogout} onHelp={() => setHelpOpen(true)} />

      <main className="max-w-[440px] mx-auto px-6 pt-2 pb-[calc(11rem+env(safe-area-inset-bottom))] space-y-[9px]">
        {tab === "products" ? (
          <>
            <h1 className={titleCls}>{products.length ? "Таны бараа" : "Эхний бараагаа нэмээрэй"}</h1>
            <p className="pb-0.5 text-[14px] leading-[20px] text-muted-foreground">{products.length ? `${products.length} бараанаас ${inStock} нь захиалагчид харагдаж байна.` : "Нэмсэн бараа тань захиалагчид шууд харагдаж, хүргэлтээр захиалагдана."}</p>
            {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}
            {needsQr && (
              <OrderCard>
                <MenuRow icon={QrCode} label="Төлбөрийн QR дутуу" sub="Байршуулбал барааны төлбөр шууд танд орно." right={<RowAction next onClick={() => show("qr")}>Нэмэх</RowAction>} />
              </OrderCard>
            )}
            {products.length === 0 && <StepList steps={["Барааны нэр, үнээ бичнэ", "Зургийг нь сонгоно", "Захиалагчид шууд харагдана"]} />}
            {products.length > 0 && (
              <OrderCard>
                {products.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 px-3 py-2">
                    <button type="button" onClick={() => setForm({ item: p })} aria-label={`${p.name} засах`} className={`min-w-0 flex-1 min-h-12 flex items-center gap-2.5 text-left ${p.inStock ? "" : "opacity-55"}`}>
                      {p.imageUrl ? <img src={p.imageUrl} alt="" className="shrink-0 w-12 h-12 rounded-[12px] object-cover" /> : <span className="shrink-0 w-12 h-12 rounded-[12px] bg-secondary text-primary flex items-center justify-center"><Package className="w-5 h-5" /></span>}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] leading-[18px] font-semibold truncate">{p.name}</span>
                        <span className="block mt-0.5 text-[12px] leading-[16px] font-normal text-muted-foreground tabular">₮{p.price.toLocaleString()} / {p.unit}{!p.inStock && " · Дууссан"}</span>
                      </span>
                    </button>
                    <Switch on={p.inStock} onChange={(on) => void setStock(p, on)} label={`${p.name} байгаа`} />
                  </div>
                ))}
              </OrderCard>
            )}
          </>
        ) : (
          <>
            <h1 className={titleCls}>{partner.paymentQrUrl ? "Төлбөрийн QR" : "QR-аа байршуулаарай"}</h1>
            <p className="pb-0.5 text-[14px] leading-[20px] text-muted-foreground">Захиалагч барааны төлбөрийг энэ QR-аар шууд танд төлнө. Хүргэлтийн төлбөр тусдаа.</p>
            {error && <p role="alert" className="text-[13px] leading-[18px] font-medium text-destructive">{error}</p>}
            {partner.paymentQrUrl ? (
              <OrderCard>
                <div className="p-4 flex flex-col items-center gap-2">
                  <PhotoZoom src={partner.paymentQrUrl} alt="Төлбөрийн QR" className="w-56 h-56 rounded-[14px] bg-white" />
                  <p className="text-[12px] leading-[16px] text-muted-foreground">Дарж томруулаад утсаараа уншуулж шалгаарай.</p>
                </div>
              </OrderCard>
            ) : <StepList steps={["Банкны апп-даа QR-аа нээнэ", "Дэлгэцийн зургийг нь авна", "Доорх товчоор зургаа сонгоно"]} />}
          </>
        )}
      </main>

      <input ref={qrRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void pickQr(e.target.files?.[0]); e.target.value = ""; }} />
      <BottomBar above>
        {tab === "products"
          ? <button type="button" onClick={() => setForm({})} className={`${mainBtn} ${products.length ? "" : "hv-next"}`}><Plus className="w-5 h-5" /> Бараа нэмэх</button>
          : <button type="button" onClick={() => qrRef.current?.click()} disabled={qrBusy} className={`${mainBtn} ${partner.paymentQrUrl ? "" : "hv-next"}`}>{qrBusy ? <Spinner className="w-5 h-5" /> : <>{partner.paymentQrUrl ? "QR солих" : "QR байршуулах"} <FlowIcon name="arrow" /></>}</button>}
      </BottomBar>
      <TabBar value={tab} onChange={show} items={[{ key: "products", label: "Бараа", icon: Package }, { key: "qr", label: "Төлбөр", icon: QrCode, badge: needsQr ? 1 : 0 }]} />

      <ProductForm target={form} onSave={save} onDelete={onDeleteProduct} onClose={() => setForm(null)} />
      <HelpModal open={helpOpen} title="Хэрхэн ашиглах вэ?" steps={PARTNER_HELP_STEPS} onClose={() => setHelpOpen(false)} />
    </div>
  );
}

function StepList({ steps }: { steps: string[] }) {
  return (
    <OrderCard>
      {steps.map((t, i) => <div key={t} className="flex items-center gap-2.5 px-3 py-3"><RowNumber n={i + 1} /><p className="text-[14px] leading-[18px] font-semibold">{t}</p></div>)}
    </OrderCard>
  );
}
