// Үндсэн үйлчилгээнүүд — хэрэглэгчийн эхний дэлгэц дээр харагдана.
//
// Гурван түвшин:
//   1. Үйлчилгээ (SERVICES)          — бараа хүргэлт, крантай машин, ...
//   2. Дэд төрөл (service.subs)      — карго, тээш, олон ширхэгтэй, ...
//   3. Ачааны мэдээлэл               — зураг, кг, хагарах, яаралтай
//      (needsCargo = true үйлчилгээнд л асууна)
//
// Шинэ үйлчилгээ нэмэхдээ энэ жагсаалтад нэг мөр нэмэхэд хангалттай.
// `id` нь DB-д (orders.service_id / sub_service_id) хадгалагдана —
// нэг удаа өгсөн id-г бүү өөрчил.

export interface SubService {
  id: string;
  label: string;
  desc?: string;
  /**
   * Сонголтод харуулахгүй — хуучин захиалгын нэрийг зөв харуулахын тулд л
   * үлдсэн (DB-д хадгалагдсан id-г устгаж болохгүй).
   */
  hidden?: boolean;
}

export interface Service {
  id: string;
  label: string;
  emoji: string;
  desc: string;
  notePlaceholder: string;
  /** Ачааны зураг/жин/хагарах/яаралтай асуух эсэх */
  needsCargo: boolean;
  subs: SubService[];
}

/** Нэг мөрт багтах богино нэр */
export const SERVICE_SHORT: Record<string, string> = {
  goods: "20 кг хүртэл ачаа",
  "goods-heavy": "20 кг-аас дээш ачаа",
  kids: "Хүүхэд хүргэлт",
};

// Ачааны машинуудад давтагдах дэд төрлүүд
const LOAD_SUBS: SubService[] = [
  { id: "many",     label: "Олон ширхэгтэй",    desc: "Хэд хэдэн ачаа, ачих буулгах удаан" },
  { id: "few",      label: "Цөөн ширхэгтэй",    desc: "1–3 ширхэг ачаа" },
  { id: "handcarry", label: "Гараас гарт зөөхөөр", desc: "Зөөж ачих шаардлагатай" },
  { id: "negotiate", label: "Тохиролцох",        desc: "Оператортой ярилцаж тохирно" },
];

export const SERVICES: Service[] = [
  {
    id: "goods",
    label: "Бараа хүргэлт 20кг хүртэл",
    emoji: "📦",
    desc: "Жижиг илгээмж, баглаа боодол",
    notePlaceholder: "Жишээ: орцны код 12#, ирэхээсээ өмнө залгана уу",
    needsCargo: true,
    subs: [
      // Сонгох шаардлагагүй — хаягаас аль хэдийн тодорхой (хуучин захиалгад үлдээв)
      { id: "cargo",    label: "Карго",           desc: "Каргоны илгээмж авах", hidden: true },
      { id: "luggage",  label: "Тээш",            desc: "Тээшийн ачаа", hidden: true },
      { id: "grocery",  label: "Хүнсний дэлгүүр", desc: "Хүнсний бараа авах", hidden: true },
      { id: "shop",     label: "Барааны дэлгүүр", desc: "Барааны дэлгүүрээс авах", hidden: true },
      // "Гараас гарт" товчтой давхардсан тул сонголтоос нуув
      { id: "hand",     label: "Гараас гарт",     desc: "Шууд гардуулж өгөх", hidden: true },
      // "Онцгой яаралтай" товчтой давхардаж байсан тул сонголтоос хасав
      { id: "express",  label: "Онцгой хурдан",   desc: "Бусдаас түрүүлж хүргэнэ", hidden: true },
    ],
  },
  {
    id: "goods-heavy",
    label: "Бараа хүргэлт 20кг дээш",
    emoji: "🧳",
    desc: "Хүнд, овор ихтэй ачаа",
    notePlaceholder: "Жишээ: 3 том хайрцаг, 2-р давхраас буулгана",
    needsCargo: true,
    subs: LOAD_SUBS,
  },
  {
    id: "truck-2t",
    label: "2 хүртэл тонн ачааны машин",
    emoji: "🚚",
    desc: "Портер, жижиг ачааны машин",
    notePlaceholder: "Ачааны төрөл, ачигч хэрэгтэй эсэх, давхар...",
    needsCargo: true,
    subs: LOAD_SUBS,
  },
  {
    id: "truck-big",
    label: "2 тонн дээш ачааны машин",
    emoji: "🚛",
    desc: "Том оврын ачааны тээвэр",
    notePlaceholder: "Ачааны төрөл, жин, ачих буулгах нөхцөл...",
    needsCargo: true,
    subs: LOAD_SUBS,
  },
  {
    id: "kids",
    label: "Хүүхэд хүргэлт",
    emoji: "🧒",
    desc: "Хүүхдийг сургууль, гэрт нь хүргэнэ",
    notePlaceholder: "Хүүхдийн нас, хэн хүлээж авах, утасны дугаар...",
    needsCargo: false,
    subs: [],
  },
  {
    id: "crane",
    label: "Крантай машин",
    emoji: "🏗️",
    desc: "Хүнд ачаа өргөх, буулгах",
    notePlaceholder: "Ачааны жин, өндөр, ажлын хугацаа...",
    needsCargo: true,
    subs: [],
  },
  {
    id: "vacuum",
    label: "Бохир соруулах машин",
    emoji: "🚽",
    desc: "Жорлон, бохирын нүх соруулах",
    notePlaceholder: "Хэдэн куб, байршил, орох зам...",
    needsCargo: false,
    subs: [],
  },
  {
    id: "excavator",
    label: "Экскаватор",
    emoji: "🚜",
    desc: "Ухах, зөөх, цэвэрлэх ажил",
    notePlaceholder: "Ажлын төрөл, талбайн хэмжээ, хугацаа...",
    needsCargo: false,
    subs: [],
  },
  {
    id: "bobcat",
    label: "Бобкат",
    emoji: "🛻",
    desc: "Цас, хог цэвэрлэх, жижиг ухалт",
    notePlaceholder: "Ажлын төрөл, талбайн хэмжээ, хугацаа...",
    needsCargo: false,
    subs: [],
  },
];

// Одоогоор захиалж болох үйлчилгээ. Бусдыг нь түр нуусан — буцааж нээхдээ id-г нь
// энд нэмнэ (truck-2t, truck-big, crane, vacuum, excavator, bobcat).
// SERVICES-ээс бүү устга: хуучин захиалгын нэр, дүрс тэндээс гарна.
const ACTIVE_SERVICE_IDS = ["goods", "goods-heavy", "kids"];

export const ACTIVE_SERVICES: Service[] = SERVICES.filter((s) => ACTIVE_SERVICE_IDS.includes(s.id));

export function isActiveService(id?: string): boolean {
  return ACTIVE_SERVICES.some((s) => s.id === serviceById(id)?.id);
}

// Хуучин id-ууд (migration 11-ийн үеийн 5 үйлчилгээ) — өмнөх захиалгууд
// хоосон харагдахгүйн тулд шинэ үйлчилгээ рүү хөрвүүлнэ.
const LEGACY_IDS: Record<string, string> = {
  market: "goods",      // "Захаас бараа авах" → бараа хүргэлт 20кг хүртэл
  porter: "truck-2t",   // "Портер ачигчтай"   → 2 хүртэл тонн
};

export function serviceById(id?: string): Service | undefined {
  if (!id) return undefined;
  const key = LEGACY_IDS[id] ?? id;
  return SERVICES.find((s) => s.id === key);
}

export function subServiceById(serviceId?: string, subId?: string): SubService | undefined {
  if (!serviceId || !subId) return undefined;
  return serviceById(serviceId)?.subs.find((s) => s.id === subId);
}

/** Оператор/жолоочид харуулах бүтэн нэр: "Бараа хүргэлт 20кг хүртэл · Карго" */
export function serviceLabel(serviceId?: string, subId?: string): string {
  const s = serviceById(serviceId);
  if (!s) return "";
  const sub = subServiceById(serviceId, subId);
  return sub ? `${s.label} · ${sub.label}` : s.label;
}

/** Сонгож болох дэд төрлүүд (нуусныг хасна) */
export function visibleSubs(service?: Service): SubService[] {
  return service ? service.subs.filter((x) => !x.hidden) : [];
}

/** Нүүр болон захиалгын ангиллын чип — 9 үйлчилгээг гурван бүлэгт */
export type ServiceCategory = "delivery" | "freight" | "equipment";

export const SERVICE_CATEGORIES: { id: "all" | ServiceCategory; label: string }[] = [
  { id: "all", label: "Бүгд" },
  { id: "delivery", label: "Хүргэлт" },
  { id: "freight", label: "Ачаа" },
  { id: "equipment", label: "Техник" },
];

const SERVICE_CATEGORY: Record<string, ServiceCategory> = {
  goods: "delivery",
  "goods-heavy": "delivery",
  kids: "delivery",
  "truck-2t": "freight",
  "truck-big": "freight",
  crane: "equipment",
  vacuum: "equipment",
  excavator: "equipment",
  bobcat: "equipment",
};

/** Нээлттэй үйлчилгээтэй ангиллын чипүүд. Нэг л ангилал байвал чип хэрэггүй (хоосон) */
export const ACTIVE_CATEGORIES = (() => {
  const used = SERVICE_CATEGORIES.filter((c) => c.id !== "all" && ACTIVE_SERVICES.some((s) => categoryOf(s.id) === c.id));
  return used.length > 1 ? [SERVICE_CATEGORIES[0], ...used] : [];
})();

/** Өдөр тутам хамгийн их захиалагддаг 3 үйлчилгээ — том картоор */
export const FEATURED_SERVICE_IDS = ["goods", "goods-heavy", "truck-2t"] as const;

export function categoryOf(id?: string): ServiceCategory {
  const key = (id && LEGACY_IDS[id]) || id || "";
  return SERVICE_CATEGORY[key] ?? "delivery";
}

export function isFeaturedService(id?: string): boolean {
  const key = (id && LEGACY_IDS[id]) || id || "";
  return (FEATURED_SERVICE_IDS as readonly string[]).includes(key);
}
