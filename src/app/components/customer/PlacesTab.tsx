import { useState } from "react";
import { Search, Store, X } from "lucide-react";
import type { PartnerProduct } from "../shared/types";
import { fieldCls } from "../shared/Field";
import { OrderCard, softBtn, titleCls } from "../shared/OrderCard";
import { cloudinaryUrl } from "../../lib/cloudinary";
import { PARTNER_CATEGORIES, type Partner, type PartnerCategory } from "./partners";

/** Дэлгүүр, карго, зах: бараа сонгох эсвэл тэндээс нь ачаа авахуулах */
export function PlacesTab({ partners, products, onShop, onOrder }: { partners: Partner[]; products: PartnerProduct[]; onShop: (p: Partner) => void; onOrder: (p: Partner) => void }) {
  const [cat, setCat] = useState<PartnerCategory | "Бүгд">("Бүгд");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const list = partners.filter((p) => (q ? [p.name, p.address, p.detail].some((x) => x.toLowerCase().includes(q)) : cat === "Бүгд" || p.category === cat));
  const cats = ["Бүгд" as const, ...PARTNER_CATEGORIES.map((c) => c.key).filter((k) => partners.some((p) => p.category === k))];

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <h1 className={titleCls}>Хаанаас авах вэ?</h1>
        <p className="text-[14px] leading-[20px] text-muted-foreground">Газраа сонгоход авах хаяг нь өөрөө бөглөгдөнө.</p>
      </div>

      <div className="relative">
        <Search aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Газар хайх" aria-label="Газар хайх" className={`${fieldCls} pl-10 pr-11`} />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Арилгах" className="absolute right-0.5 top-0.5 w-11 h-11 flex items-center justify-center text-muted-foreground"><X className="w-4 h-4" /></button>}
      </div>

      {!q && cats.length > 2 && (
        <div className="flex gap-1.5 overflow-x-auto -mx-6 px-6 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Ангилал">
          {cats.map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={`shrink-0 min-h-11 px-3.5 rounded-[12px] border text-[13px] leading-[17px] font-bold transition-colors ${cat === c ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border text-foreground"}`}>{c}</button>
          ))}
        </div>
      )}

      {list.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          <Store aria-hidden className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-[14px] leading-[20px]">{q ? `«${query.trim()}» олдсонгүй` : "Бүртгэлтэй газар алга"}</p>
        </div>
      ) : (
        <OrderCard>
          {list.map((p) => {
            const shop = products.some((pr) => pr.partnerId === p.id && pr.inStock);
            return (
              <div key={p.id} className="flex items-center gap-2.5 px-3 py-2.5">
                {p.image
                  ? <img src={cloudinaryUrl(p.image, 160)} alt="" loading="lazy" className="shrink-0 w-14 h-14 rounded-[12px] object-cover" />
                  : <span aria-hidden className="shrink-0 w-14 h-14 rounded-[12px] bg-secondary flex items-center justify-center text-[24px]">{p.emoji}</span>}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-[14px] leading-[18px] font-semibold">{p.name}</p>
                  <p className="text-[12px] leading-[16px] text-muted-foreground">{[p.address, p.detail].filter(Boolean).join(" · ")}</p>
                </div>
                <button type="button" onClick={() => (shop ? onShop(p) : onOrder(p))} className={softBtn}>{shop ? "Бараа үзэх" : "Эндээс авах"}</button>
              </div>
            );
          })}
        </OrderCard>
      )}
    </div>
  );
}
