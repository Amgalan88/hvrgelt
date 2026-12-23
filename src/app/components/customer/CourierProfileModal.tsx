import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { IdCard, Car, Hash, Phone, Star, User, X, BadgeCheck } from "lucide-react";
import type { CourierDocs } from "../shared/types";
import { isMotorized, hasPlate } from "../../lib/vehicles";

interface CourierProfileModalProps {
  name: string;
  phone: string;
  /** DB-д хадгалсан жинхэнэ баримт */
  docs?: CourierDocs;
  /** couriers.rating — үйлчлүүлэгчдийн үнэлгээний дундаж */
  rating?: number;
  onClose: () => void;
}

type PanelKey = "license" | "car" | "plate" | "phone" | "rating";

const ORBIT: { key: PanelKey; label: string; icon: typeof IdCard }[] = [
  { key: "license", label: "Үнэмлэх", icon: IdCard },
  { key: "car",     label: "Машин",   icon: Car },
  { key: "plate",   label: "Дугаар",  icon: Hash },
  { key: "phone",   label: "Утас",    icon: Phone },
  { key: "rating",  label: "Үнэлгээ", icon: Star },
];

const RING = 108; // товчнуудын тойргийн радиус (px)

export function CourierProfileModal({ name, phone, docs, rating, onClose }: CourierProfileModalProps) {
  // Зөвхөн бодитоор байгаа мэдээллийн товчийг харуулна — юуг ч зохиож нөхөхгүй
  const vehicle = docs?.vehicle;
  const hasDocs = !!(docs?.photoUrl || docs?.licensePhotoUrl || docs?.carPhotoUrl);
  // DB-д үнэлгээ аваагүй хүргэгч 5.0 анхны утгатай тул яг 5.0-ыг бодит үнэлгээ гэж үзэхгүй
  const realRating = rating != null && rating > 0 && rating < 5 ? rating : null;
  const has: Record<PanelKey, boolean> = {
    license: isMotorized(vehicle) && !!docs?.licensePhotoUrl,
    car: !!docs?.carPhotoUrl,
    plate: hasPlate(vehicle) && !!docs?.plate,
    phone: !!phone,
    rating: realRating != null,
  };
  const available = ORBIT.filter((o) => has[o.key]);
  // Ганц мэдээлэлтэй бол сонгох зүйлгүй — тойргийг харуулахгүй
  const orbit = available.length > 1 ? available : [];
  const [panel, setPanel] = useState<PanelKey | undefined>(available[0]?.key);

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 overflow-y-auto"
      style={{ fontFamily: "var(--font-body)" }}
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-2xl w-full max-w-sm my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h3 className="font-bold" style={{ fontFamily: "var(--font-display)" }}>Таны хүргэгч</h3>
            {orbit.length > 0 && <p className="text-xs text-muted-foreground mt-0.5">Тойрсон товч дээр дарж мэдээллийг харна</p>}
          </div>
          <button onClick={onClose} aria-label="Хаах" className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Гол зураг + тойрсон товчнууд */}
          <div className="relative mx-auto" style={{ width: 280, height: orbit.length > 0 ? 280 : 140 }}>
            {/* тойргийн заагч */}
            {orbit.length > 0 && <div className="absolute rounded-full border border-dashed border-border" style={{ inset: 32 }} />}

            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="w-[124px] h-[124px] rounded-full overflow-hidden border-[3px] border-primary shadow-lg bg-secondary">
                {docs?.photoUrl
                  ? <img src={docs.photoUrl} alt={name} className="w-full h-full object-cover" />
                  : <span className="w-full h-full flex items-center justify-center text-muted-foreground"><User className="w-12 h-12" aria-hidden /></span>}
              </div>
              {docs?.verified && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-green-500/90 text-white text-xs px-2 py-0.5 rounded-full whitespace-nowrap">
                  <BadgeCheck className="w-3 h-3" /> Баталгаажсан
                </div>
              )}
            </div>

            {orbit.map((o, i) => {
              const angle = (-90 + i * (360 / orbit.length)) * (Math.PI / 180);
              const Icon = o.icon;
              const active = panel === o.key;
              return (
                <motion.button
                  key={o.key}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.05 + i * 0.05, type: "spring", damping: 18, stiffness: 300 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setPanel(o.key)}
                  className="absolute flex flex-col items-center gap-1 -translate-x-1/2 -translate-y-1/2"
                  style={{ left: 140 + RING * Math.cos(angle), top: 140 + RING * Math.sin(angle) }}
                >
                  <span
                    className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span className={`text-xs whitespace-nowrap ${active ? "text-primary" : "text-muted-foreground"}`}>
                    {o.label}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Нэр */}
          <div className="text-center">
            <p className="font-bold" style={{ fontFamily: "var(--font-display)" }}>{name}</p>
            {vehicle && <p className="text-xs text-muted-foreground mt-0.5">{vehicle}</p>}
          </div>

          {/* Сонгосон товчны дэлгэрэнгүй */}
          {panel && <AnimatePresence mode="wait">
            <motion.div
              key={panel}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="bg-secondary/40 border border-border rounded-2xl p-4"
            >
              {panel === "license" && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Жолооны үнэмлэх</p>
                  <img src={docs?.licensePhotoUrl} alt="Жолооны үнэмлэх" className="w-full rounded-xl border border-border" />
                  <div className="flex justify-between text-xs">
                    {docs?.licenseClass && <span className="text-muted-foreground">Ангилал <span className="text-foreground font-medium">{docs.licenseClass}</span></span>}
                    {docs?.licenseExpiry && <span className="text-muted-foreground">Хүчинтэй <span className="text-foreground font-medium">{docs.licenseExpiry}</span></span>}
                  </div>
                </div>
              )}

              {panel === "car" && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Тээврийн хэрэгсэл</p>
                  <img src={docs?.carPhotoUrl} alt="Машин" className="w-full rounded-xl border border-border" />
                </div>
              )}

              {panel === "plate" && (
                <div className="text-center space-y-1.5">
                  <p className="text-xs text-muted-foreground">Улсын дугаар</p>
                  <p className="text-2xl font-bold tracking-widest font-mono">{docs?.plate}</p>
                  <p className="text-xs text-muted-foreground">{vehicle}</p>
                </div>
              )}

              {panel === "phone" && (
                <div className="text-center space-y-2.5">
                  <p className="text-xs text-muted-foreground">Утасны дугаар</p>
                  <p className="text-2xl font-bold font-mono">{phone}</p>
                  <a
                    href={`tel:${phone}`}
                    className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm hover:bg-primary/90 transition-colors"
                  >
                    <Phone className="w-4 h-4" /> Залгах
                  </a>
                </div>
              )}

              {panel === "rating" && realRating != null && (
                <div className="text-center space-y-1.5">
                  <p className="text-xs text-muted-foreground">Үнэлгээ</p>
                  <div className="flex items-center justify-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-5 h-5 ${n <= Math.round(realRating) ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`}
                      />
                    ))}
                  </div>
                  <p className="text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{realRating.toFixed(1)}</p>
                  <p className="text-xs text-muted-foreground">Үйлчлүүлэгчдийн дундаж үнэлгээ</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>}

          {!hasDocs && (
            <p className="text-sm text-center text-muted-foreground">
              Энэ хүргэгчийн зураг, баримт хараахан ороогүй байна.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
