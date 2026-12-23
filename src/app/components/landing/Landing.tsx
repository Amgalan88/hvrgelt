import { useEffect, useRef, useState, type ReactNode } from "react";
import { InstallButton } from "../shared/InstallApp";
import { motion } from "motion/react";
import {
  ArrowRight, ChevronRight, Phone, Clock, MapPin, Truck, Package, Zap, BadgeCheck, Smartphone, Bike, IdCard, Navigation, type LucideIcon,
} from "lucide-react";
import { Logo, LogoMark } from "../shared/Logo";
import { SERVICES, SERVICE_CATEGORIES, categoryOf, type ServiceCategory } from "../customer/services";
import { SERVICE_ICON } from "../customer/serviceIcons";
import { ServiceRow } from "../customer/ServiceRow";
import { PHONES, WORK_HOURS, CITY, SOCIAL, SITE, COMPANY, LAUNCH_SHORT } from "../../lib/contact";
import type { Tariff } from "../../lib/pricing";

export type LegalKey = "terms" | "privacy" | "about" | "contact";

interface LandingProps {
  /** Нэвтэрсэн session байгаа эсэх — товчны бичиг өөрчлөгдөнө */
  hasSession: boolean;
  /** Захиалагчаар эсвэл хүргэгчээр эхлэх */
  onStart: (mode: "customer" | "courier") => void;
  onLegal: (page: LegalKey) => void;
  /** Нээлтийн өмнө (захиалга хаалттай) — нээлтийн өдрийг харуулна */
  prelaunch?: boolean;
  /** null = тариф ачаалагдаагүй. Үнэгүй бол карт дээр үнэ харуулахгүй. */
  tariff?: Tariff | null;
}

const FACTS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Zap, title: "30 секунд", body: "захиалга өгөхөд" },
  { icon: Clock, title: "~30 минут", body: "хотын дотор хүргэлт" },
  { icon: Navigation, title: "Бодит цагт", body: "хүргэгчээ газрын зураг дээр" },
  { icon: BadgeCheck, title: "Шалгагдсан", body: "хүргэгч бүр баримттай" },
];

const STEPS = [
  { title: "Хаягаа оруулна", body: "Юу, хаанаас, хаашаа хүргэхээ гурван асуултаар хэлнэ. Газрын зураг дээр цэгээ заавал хүргэгч шууд олно." },
  { title: "Үнээ зөвшөөрнө", body: "Оператор үнийг тогтооно. Та апп дээрээ зөвшөөрч төлбөрөө хийнэ." },
  { title: "Хүргэгч ирнэ", body: "Чөлөөтэй хүргэгч томилогдож ачааг авна. Хаана явааг газрын зураг дээр харна." },
  { title: "Хүлээн авна", body: "Хүргэгдсэний дараа хүргэгчээ үнэлж, санал хүсэлтээ үлдээнэ." },
];

const COURIER_NEEDS: { icon: LucideIcon; text: string }[] = [
  { icon: Bike, text: "Явган, дугуй, мопед, мотоцикл эсвэл машин" },
  { icon: Smartphone, text: "Интернэттэй ухаалаг утас" },
  { icon: IdCard, text: "Цээж зураг, үнэмлэх — моторт хэрэгсэлд жолооны үнэмлэх" },
];

function FacebookIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}

/** Апп-ын жинхэнэ эхний дэлгэцийн жижигрүүлсэн загвар — hero-д бүтээгдэхүүнээ харуулна */
function PhonePreview() {
  const rows = SERVICES.slice(0, 5);
  return (
    <div className="relative ml-auto w-[280px] rounded-2xl bg-[#0b0d12] p-[10px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)] ring-1 ring-white/10" aria-hidden>
      <div className="rounded-2xl overflow-hidden bg-[#f7f5f2] text-[#16181d]">
        <div className="flex items-center justify-between px-5 pt-3 pb-1 text-xs font-semibold">
          <span>9:41</span>
          <span className="w-16 h-4 rounded-full bg-[#0b0d12]" />
          <span>5G</span>
        </div>
        <div className="flex items-center gap-1.5 px-4 py-2">
          <LogoMark size={22} />
          <span className="text-sm font-extrabold tracking-tight">Дархан <span style={{ color: "#ff6028" }}>хүргэлт</span></span>
        </div>
        <div className="px-4 pt-1.5">
          <div className="grid grid-cols-4 gap-1">
            <span className="h-[3px] rounded-full bg-[#ff6028]" />
            <span className="h-[3px] rounded-full bg-[#d9d5ce]" />
            <span className="h-[3px] rounded-full bg-[#d9d5ce]" />
            <span className="h-[3px] rounded-full bg-[#d9d5ce]" />
          </div>
          <p className="text-lg font-bold leading-tight mt-2.5">Юу хүргүүлэх вэ?</p>
          <p className="text-xs text-[#646976] mt-0.5">Үйлчилгээгээ сонгоно уу</p>
        </div>
        <div className="mx-4 mt-1.5 mb-3 divide-y divide-black/[0.06]">
          {rows.map((sv, i) => {
            const Icon = SERVICE_ICON[sv.id] ?? Package;
            return (
              <div key={sv.id} className="flex items-center gap-2.5 py-2">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${i === 0 ? "bg-[#ff6028] text-white" : "bg-[#ff6028]/10 text-[#d9480f]"}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-xs font-semibold leading-tight truncate">{sv.label}</span>
                  <span className="block text-xs text-[#646976] truncate">{sv.desc}</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#646976]" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Гурван дугаарыг нэг «Залгах» товч дотор */
function CallButton() {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full max-w-md">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full min-h-12 rounded-2xl border border-white/25 bg-white/10 hover:bg-white/20 flex items-center justify-center gap-2 font-bold text-base transition-colors"
      >
        <Phone className="w-5 h-5 text-[var(--brand)]" /> Залгах
      </button>
      {open && (
        <div className="mt-2 grid gap-2" role="group" aria-label="Утасны дугаарууд">
          {PHONES.map((p) => (
            <a
              key={p.tel}
              href={`tel:${p.tel}`}
              className="min-h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center font-bold tabular text-base hover:bg-white/20"
            >
              {p.label}
            </a>
          ))}
        </div>
      )}
      <p className="text-sm text-white/75 mt-2">Өдөр бүр {WORK_HOURS}</p>
    </div>
  );
}

/** Хэвтээ цэс тасархай харагдахад ирмэг бүдгэрч, гүйлгэхийг илтгэнэ. */
function EdgeScroll({ children }: { children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth;
      setEdge({
        left: el.scrollLeft > 2,
        right: max - el.scrollLeft > 2,
      });
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, []);

  const mask = `linear-gradient(to right, ${edge.left ? "transparent" : "#000"} 0, #000 16px, #000 calc(100% - 36px), ${edge.right ? "transparent" : "#000"} 100%)`;

  return (
    <div className="relative">
      <div
        ref={scroller}
        className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        {children}
      </div>
      {edge.right && (
        <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 flex items-center text-white" aria-hidden>
          <ChevronRight className="w-5 h-5 drop-shadow" />
        </span>
      )}
      {edge.right && <span className="sr-only">Хажуу тийш гүйлгэж бусад цэсийг харна</span>}
    </div>
  );
}

/** Хэсгийн гарчиг — бүх хэсэгт нэг хэмжээ */
function SectionHead({ title, body }: { title: string; body: string }) {
  return (
    <div className="max-w-2xl">
      <h2 style={{ fontWeight: 700, fontSize: "clamp(1.6rem, 3.6vw, 2.25rem)", lineHeight: 1.12, letterSpacing: "-0.025em", textWrap: "balance" }}>{title}</h2>
      <p className="text-muted-foreground text-base mt-3 leading-relaxed">{body}</p>
    </div>
  );
}

/** Нийтэд нээлттэй нүүр хуудас — нэвтрээгүй зочинд харагдана */
export function Landing({ hasSession, onStart, onLegal, prelaunch = false, tariff = null }: LandingProps) {
  const year = new Date().getFullYear();
  const [cat, setCat] = useState<"all" | ServiceCategory>("all");
  const pool = cat === "all" ? SERVICES : SERVICES.filter((sv) => categoryOf(sv.id) === cat);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* ── Зарлал: хүргэгч бүртгэж байна ── */}
      {!hasSession && (
        <button
          type="button"
          onClick={() => onStart("courier")}
          className="group w-full min-h-11 bg-[#16181d] text-white px-4 py-2 flex items-center justify-center gap-2.5 text-sm font-medium"
        >
          <span className="w-2 h-2 rounded-full bg-[var(--brand)] shrink-0" aria-hidden />
          <span>Хүргэгч бүртгэж байна{prelaunch && <span className="text-white/75"> · {LAUNCH_SHORT}-нд нээгдэнэ</span>}</span>
          <span className={`${prelaunch ? "hidden sm:inline-flex" : "inline-flex"} items-center gap-1 font-semibold underline underline-offset-4`}>
            Бүртгүүлэх <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </button>
      )}
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-[#0b0d12] text-white">
        {/* Дарханы зураг: утсан дээр дээд хэсэгт, компьютер дээр баруун талд тод харагдаж, бичгийн ард бүдгэрнэ */}
        <div className="absolute inset-x-0 top-[116px] h-[250px] md:top-0 md:h-auto md:bottom-0 md:left-[34%]" aria-hidden>
          <img src="/banner.jpg" alt="" className="w-full h-full object-cover object-[50%_12%] md:object-[50%_20%]" />
          <div className="absolute inset-0 md:hidden" style={{ background: "linear-gradient(180deg, #0b0d12 0%, rgba(11,13,18,0.1) 22%, rgba(11,13,18,0.1) 50%, #0b0d12 100%)" }} />
          <div className="absolute inset-0 hidden md:block" style={{ background: "linear-gradient(90deg, #0b0d12 0%, rgba(11,13,18,0.55) 30%, rgba(11,13,18,0.12) 65%), linear-gradient(180deg, rgba(11,13,18,0.75) 0%, rgba(11,13,18,0) 22%, rgba(11,13,18,0) 75%, rgba(11,13,18,0.7) 100%)" }} />
        </div>

        <div className="relative max-w-6xl mx-auto px-5 md:px-8">
          <nav className="flex items-center justify-between pt-5 pb-3 md:py-5">
            <Logo textColor="#fff" />
            <div className="flex items-center gap-2 md:gap-6">
              <a href="#services" className="hidden md:inline-flex items-center min-h-11 text-sm font-medium text-white hover:underline underline-offset-4">Үйлчилгээ</a>
              <a href="#how" className="hidden md:inline-flex items-center min-h-11 text-sm font-medium text-white hover:underline underline-offset-4">Хэрхэн ажилладаг</a>
              <a href="#couriers" className="hidden md:inline-flex items-center min-h-11 text-sm font-medium text-white hover:underline underline-offset-4">Хүргэгч болох</a>
              <button
                type="button"
                onClick={() => onStart("customer")}
                className="min-h-11 text-sm font-semibold bg-white text-[#16181d] hover:bg-white/90 px-4 rounded-2xl transition-colors"
              >
                {hasSession ? "Апп руу" : "Нэвтрэх"}
              </button>
            </div>
          </nav>
          {/* Утсан дээр — компьютерын цэсийн ижил холбоосууд. Хажуу тийш гүйлгэнэ. */}
          <div className="md:hidden">
            <EdgeScroll>
              {([["#services", "Үйлчилгээ"], ["#how", "Хэрхэн ажилладаг"], ["#couriers", "Хүргэгч болох"]] as const).map(([href, label]) => (
                <a key={href} href={href} className="shrink-0 min-h-11 inline-flex items-center text-sm font-medium text-white pr-2.5">{label}</a>
              ))}
            </EdgeScroll>
          </div>

          <div className="grid md:grid-cols-[1.15fr_1fr] gap-10 items-center pt-40 pb-10 md:pt-12 md:pb-16">
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            >
              <div className="flex items-center gap-4">
                <img
                  src="/logo-full.png"
                  alt="Дархан хүргэлт — Хурдан. Найдвартай. Дархандаа. 9937 · 8837 · 9637-1961, «Морьтой Бэрс» ХХК"
                  width={112}
                  height={112}
                  className="w-16 h-16 md:w-20 md:h-20 rounded-full shadow-lg shrink-0"
                />
                <p className="text-sm text-white/90">Дархан хотын 65 жилийн ойд зориулав</p>
              </div>
              <h1 className="text-white" style={{ fontWeight: 700, fontSize: "clamp(2.5rem, 5.6vw, 4rem)", lineHeight: 1.02, letterSpacing: "-0.035em" }}>
                Хурдан.<br />Найдвартай.<br />
                <span style={{ color: "var(--brand)" }}>Дархандаа.</span>
              </h1>
              <p className="text-white/85 text-base md:text-lg leading-relaxed max-w-md">
                Илгээмжээс эхлээд крантай машин хүртэл — нэг апп-аас захиалж, хүргэгчээ газрын зураг дээр хянаарай.
              </p>

              <div className="flex flex-col items-start gap-1 max-w-md w-full">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onStart("customer")}
                  className="w-full h-14 min-h-14 bg-[var(--brand)] text-white rounded-2xl flex items-center justify-center gap-2 font-bold text-base hover:brightness-105 transition"
                >
                  {hasSession ? "Үргэлжлүүлэх" : "Захиалга өгөх"} <ArrowRight className="w-5 h-5" />
                </motion.button>
                {!hasSession && (
                  <button
                    type="button"
                    onClick={() => onStart("courier")}
                    className="min-h-11 inline-flex items-center gap-1.5 px-1 text-base font-semibold text-white underline underline-offset-4 hover:text-white/90"
                  >
                    Хүргэгч болох
                  </button>
                )}
              </div>

              <div className="pt-1">
                <CallButton />
                <InstallButton variant="hero" className="mt-2 min-h-11" />
              </div>
            </motion.div>

            <motion.div
              className="hidden md:block"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
            >
              <PhonePreview />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Давуу тал ── */}
      <section className="border-b border-border">
        <div className="max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-2 md:grid-cols-4">
          {FACTS.map(({ icon: Icon, title, body }, i) => (
            <div
              key={title}
              className={`flex items-start gap-3 py-5 md:py-7 ${i % 2 === 1 ? "pl-4 md:pl-6" : "pr-4"} ${i >= 2 ? "border-t md:border-t-0 border-border" : ""} ${i > 0 ? "md:border-l md:border-border md:pl-6" : ""}`}
            >
              <Icon className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden />
              <div className="min-w-0">
                <p className="font-semibold text-base leading-tight">{title}</p>
                <p className="text-sm text-muted-foreground leading-snug mt-0.5">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-5 md:px-8">
        {/* ── Үйлчилгээ ── */}
        <section id="services" className="py-12 md:py-20 scroll-mt-4">
          <SectionHead title="Жижиг илгээмжээс хүнд техник хүртэл" body="Есөн төрлийн үйлчилгээ нэг дор. Сонгосон үйлчилгээндээ тохирох хүргэгч эсвэл техник томилогдоно." />

          <div className="flex gap-2 overflow-x-auto mt-6 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Үйлчилгээний ангилал">
            {SERVICE_CATEGORIES.map((c) => {
              const on = cat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setCat(c.id)}
                  className={`shrink-0 min-h-11 px-4 rounded-full border text-sm font-semibold transition-colors ${
                    on ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-foreground hover:border-primary/40"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <ul className="mt-3 grid md:grid-cols-2 md:gap-x-12">
            {pool.map((sv) => (
              <li key={sv.id} className="border-b border-border">
                <ServiceRow sv={sv} tariff={tariff} onClick={() => onStart("customer")} />
              </li>
            ))}
          </ul>
        </section>

        {/* ── Хэрхэн ажилладаг — логоны маршрутын зураасаар ── */}
        <section id="how" className="py-12 md:py-20 border-t border-border scroll-mt-4">
          <SectionHead title="Авах цэгээс хүргэх цэг хүртэл" body="Захиалга бүр дөрвөн шатаар явна. Аль шатанд явааг апп дээрээ шууд харна." />

          <ol className="relative mt-9 grid gap-8 md:grid-cols-4 md:gap-6">
            {/* Цэгэн зам — утсан дээр босоо, компьютер дээр хэвтээ */}
            <span aria-hidden className="absolute hidden md:block left-3 right-[23%] top-[9px] border-t-2 border-dotted border-primary/40" />
            {STEPS.map((s, i) => {
              const last = i === STEPS.length - 1;
              return (
                <li key={s.title} className="relative pl-10 md:pl-0 md:pt-10">
                  {!last && <span aria-hidden className="absolute left-[9px] top-5 -bottom-8 border-l-2 border-dotted border-primary/40 md:hidden" />}
                  <span className="absolute left-0 top-0 md:left-0 flex items-center justify-center w-5 h-5">
                    {i === 0 ? (
                      <span className="w-5 h-5 rounded-full bg-[#12a150] ring-4 ring-background" />
                    ) : last ? (
                      <MapPin className="w-6 h-6 text-primary fill-primary/15 bg-background" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full bg-background border-[3px] border-primary" />
                    )}
                  </span>
                  <p className="font-semibold text-lg leading-tight">{s.title}</p>
                  <p className="text-muted-foreground mt-2 leading-relaxed text-base">{s.body}</p>
                </li>
              );
            })}
          </ol>
        </section>

        {/* ── Хүргэгч болох ── */}
        {!hasSession && (
          <section id="couriers" className="py-4 md:py-8 scroll-mt-4">
            <div className="rounded-2xl bg-[#16181d] text-white p-6 md:p-12 grid md:grid-cols-2 gap-8 md:gap-12 md:items-center">
              <div>
                <p className="text-sm font-medium text-[#ff8a5c]">Одоо бүртгэж байна</p>
                <h2 className="text-white mt-2" style={{ fontWeight: 700, fontSize: "clamp(1.6rem, 3.6vw, 2.25rem)", lineHeight: 1.12, letterSpacing: "-0.025em", textWrap: "balance" }}>
                  Чөлөөт цагаараа хүргэлт хийж орлого ол
                </h2>
                <p className="text-white/75 text-base mt-3 leading-relaxed">
                  Хүссэн цагтаа ажилд гарч, ойрхон захиалга аваарай. Хүргэлт бүрийн орлогоо апп дээрээ шууд харна. Баримт бичиг баталгаажсаны дараа захиалга авч эхэлнэ.
                </p>
              </div>
              <div>
                <ul className="divide-y divide-white/10">
                  {COURIER_NEEDS.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-3.5 py-3 text-base text-white/90">
                      <Icon className="w-5 h-5 text-[#ff8a5c] shrink-0" aria-hidden /> {text}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => onStart("courier")}
                  className="mt-5 w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-14 bg-white text-[#16181d] font-bold px-6 rounded-2xl hover:bg-white/90 transition-colors"
                >
                  Хүргэгчээр бүртгүүлэх <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ── Холбоо барих ── */}
        <section className="py-12 md:py-20 grid md:grid-cols-2 gap-6 md:gap-12 items-start">
          <div>
            <SectionHead title="Утсаар ч захиалж болно" body="Оператор утсаар захиалгыг тань хүлээн авч, апп-д бүртгэнэ." />
            <p className="flex flex-wrap gap-x-5 gap-y-1 mt-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-2"><Clock className="w-4 h-4" aria-hidden /> Өдөр бүр {WORK_HOURS}</span>
              <span className="flex items-center gap-2"><MapPin className="w-4 h-4" aria-hidden /> {CITY}</span>
            </p>
          </div>
          <ul className="divide-y divide-border">
            {PHONES.map((p) => (
              <li key={p.tel}>
                <a href={`tel:${p.tel}`} className="group flex items-center gap-3.5 min-h-16">
                  <Phone className="w-5 h-5 text-primary" aria-hidden />
                  <span className="flex-1 font-semibold text-xl tracking-tight">{p.label}</span>
                  <span className="text-sm font-semibold text-primary group-hover:underline underline-offset-4">Залгах</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="bg-[#0b0d12] text-white/75">
        <div className="max-w-6xl mx-auto px-5 md:px-8 py-10 grid gap-x-6 gap-y-8 grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4 col-span-2 md:col-span-1">
            <Logo textColor="#fff" />
            <p className="text-sm leading-relaxed max-w-xs">Дархан хотын хүргэлтийн платформ. Үйлчлүүлэгч, хүргэгч, дэлгүүрүүдийг нэг дор холбоно.</p>
            <div className="flex items-center gap-2">
              <a href={SOCIAL.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"
                className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center hover:bg-white/20 hover:text-white transition-colors">
                <FacebookIcon />
              </a>
              <a href={SOCIAL.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"
                className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center hover:bg-white/20 hover:text-white transition-colors">
                <InstagramIcon />
              </a>
            </div>
          </div>
          <div>
            <p className="text-white font-semibold mb-1">Үйлчилгээ</p>
            <ul className="text-sm">
              {SERVICES.slice(0, 5).map((sv) => (
                <li key={sv.id}>
                  <button type="button" onClick={() => onStart("customer")} className="min-h-11 flex items-center font-normal text-sm leading-snug hover:text-white text-left">{sv.label}</button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-white font-semibold mb-1">Компани</p>
            <ul className="text-sm">
              <li><button type="button" onClick={() => onLegal("about")} className="min-h-11 flex items-center font-normal text-sm text-left hover:text-white">Бидний тухай</button></li>
              <li><button type="button" onClick={() => onStart("courier")} className="min-h-11 flex items-center font-normal text-sm text-left hover:text-white">Хүргэгч болох</button></li>
              <li><button type="button" onClick={() => onLegal("terms")} className="min-h-11 flex items-center font-normal text-sm text-left hover:text-white">Үйлчилгээний нөхцөл</button></li>
              <li><button type="button" onClick={() => onLegal("privacy")} className="min-h-11 flex items-center font-normal text-sm text-left hover:text-white">Нууцлалын бодлого</button></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-6xl mx-auto px-5 md:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-sm text-white/75">
            <span>© {year} {COMPANY} · {SITE}. Бүх эрх хуулиар хамгаалагдсан.</span>
            <button type="button" onClick={() => onLegal("contact")} className="min-h-11 font-normal text-sm hover:text-white">Холбоо барих</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
