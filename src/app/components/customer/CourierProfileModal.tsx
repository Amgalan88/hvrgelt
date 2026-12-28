import { BadgeCheck, Bike, Hash, IdCard, Phone, Star, User } from "lucide-react";
import type { CourierDocs } from "../shared/types";
import { MenuRow } from "../shared/Menu";
import { OrderCard, OrderNotice, mainBtn } from "../shared/OrderCard";
import { PhotoZoom } from "../shared/OrderFacts";
import { Sheet } from "../shared/Sheet";
import { isMotorized, hasPlate } from "../../lib/vehicles";

interface CourierProfileModalProps {
  open: boolean;
  name: string;
  phone: string;
  /** DB-д хадгалсан жинхэнэ баримт */
  docs?: CourierDocs;
  /** couriers.rating: захиалагчдын үнэлгээний дундаж */
  rating?: number;
  onClose: () => void;
}

/** Таны хүргэгч: зураг, унаа, дугаар. Зөвхөн бодитоор байгаа мэдээллийг харуулна */
export function CourierProfileModal({ open, name, phone, docs, rating, onClose }: CourierProfileModalProps) {
  const vehicle = docs?.vehicle;
  // Үнэлгээ аваагүй хүргэгч DB-д 5.0 анхны утгатай тул яг 5.0-ыг бодит үнэлгээ гэж үзэхгүй
  const realRating = rating != null && rating > 0 && rating < 5 ? rating : null;
  const thumb = "w-16 h-11 rounded-[10px]";
  return (
    <Sheet
      open={open}
      onClose={onClose}
      z={100}
      title="Таны хүргэгч"
      footer={phone ? <a href={`tel:${phone}`} className={mainBtn}><Phone className="w-[18px] h-[18px]" /> {phone} руу залгах</a> : undefined}
    >
      <div className="flex items-center gap-4">
        {docs?.photoUrl
          ? <PhotoZoom src={docs.photoUrl} alt={name} className="w-[84px] h-[84px] rounded-full" />
          : <span className="shrink-0 w-[84px] h-[84px] rounded-full bg-secondary text-primary flex items-center justify-center"><User className="w-9 h-9" aria-hidden /></span>}
        <div className="min-w-0 space-y-1.5">
          <p className="text-[19px] leading-[25px] font-bold">{name}</p>
          {docs?.verified && <p className="flex items-center gap-1.5 text-[13px] leading-[17px] font-semibold text-primary"><BadgeCheck className="w-4 h-4" /> Баримт нь шалгагдсан</p>}
        </div>
      </div>
      <OrderCard>
        {vehicle && <MenuRow icon={Bike} label={vehicle.charAt(0).toUpperCase() + vehicle.slice(1)} sub="Хүргэх хэрэгсэл" right={docs?.carPhotoUrl && <PhotoZoom src={docs.carPhotoUrl} alt="Хүргэх хэрэгсэл" className={thumb} />} />}
        {hasPlate(vehicle) && docs?.plate && <MenuRow icon={Hash} label={docs.plate} sub="Улсын дугаар" />}
        {isMotorized(vehicle) && docs?.licensePhotoUrl && (
          <MenuRow icon={IdCard} label="Жолооны үнэмлэх" sub={[docs.licenseClass && `Ангилал ${docs.licenseClass}`, docs.licenseExpiry && `${docs.licenseExpiry} хүртэл`].filter(Boolean).join(" · ")} right={<PhotoZoom src={docs.licensePhotoUrl} alt="Жолооны үнэмлэх" className={thumb} />} />
        )}
        {realRating != null && <MenuRow icon={Star} label={`${realRating.toFixed(1)} од`} sub="Захиалагчдын дундаж үнэлгээ" />}
        {!docs?.photoUrl && !docs?.carPhotoUrl && <OrderNotice>Энэ хүргэгчийн зураг хараахан ороогүй байна.</OrderNotice>}
      </OrderCard>
    </Sheet>
  );
}
