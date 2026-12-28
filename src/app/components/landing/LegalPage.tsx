import { ArrowLeft } from "lucide-react";
import { Logo } from "../shared/Logo";
import { OrderCard, titleCls } from "../shared/OrderCard";
import { roundBtn } from "../shared/Sheet";
import { PHONES, WORK_HOURS, CITY, SOCIAL, SITE } from "../../lib/contact";
import type { LegalKey } from "./Landing";

const PHONE_LIST = PHONES.map((p) => p.label).join(", ");
const short = (url: string) => url.replace("https://www.", "");

const PAGES = {
  terms: {
    title: "Үйлчилгээний нөхцөл",
    content: [
      { heading: "1. Ерөнхий заалт", body: "hvrgelt.mn нь Дархан хотод үйл ажиллагаа явуулдаг хүргэлтийн үйлчилгээ юм. Платформыг ашигласнаар та доорх нөхцөлийг зөвшөөрсөнд тооцогдоно." },
      { heading: "2. Үйлчилгээний тайлбар", body: "Бид хэрэглэгчийн захиалгыг хүлээн авч, хүргэгчээр дамжуулан тогтоосон хаягт хүргэх үйлчилгээ үзүүлнэ. Захиалгын үнийг оператор тогтооно." },
      { heading: "3. Хариуцлага", body: "Хүргэлтийн явцад эвдэрч гэмтсэн болон алдагдсан эд зүйлийн хариуцлагыг hvrgelt.mn хүлээнэ. Ачааг хүлээн авахдаа заавал шалгана уу." },
      { heading: "4. Захиалга цуцлах", body: "Хүргэгч томилогдохоос өмнө захиалгыг цуцлах боломжтой. Томилогдсоны дараа цуцлах тохиолдолд нэмэлт төлбөр гарч болно." },
      { heading: "5. Төлбөр тооцоо", body: "Хүргэлтийн хөлс нь зай, ачааны жин, цаг зэргээс хамаарна. Доод хөлс 5,000₮. Төлбөрийг хүргэлтийн дараа бэлнээр эсвэл шилжүүлгээр төлнө." },
      { heading: "6. Хязгаарлагдмал ачаа", body: "Хууль бус, аюултай, хортой бодис агуулсан болон мал амьтан тээвэрлэхийг хориглоно. Ийм захиалгыг цуцлах эрхийг бид хадгална." },
    ],
  },
  privacy: {
    title: "Нууцлалын бодлого",
    content: [
      { heading: "1. Мэдээлэл цуглуулах", body: "Бид таны нэр, утасны дугаар болон хүргэлтийн хаягийг захиалга хийх зорилгоор цуглуулна. Та хүсвэл GPS байршил, ачааны зураг, хаягийн дуут мессеж хавсаргаж болно; эдгээрийг тухайн захиалгыг гүйцэтгэх оператор, хүргэгч л үзэж, сонсоно. Бусад хувийн мэдээллийг цуглуулдаггүй." },
      { heading: "2. Мэдээлэл ашиглах", body: "Таны мэдээллийг зөвхөн захиалгыг амжилттай хүргэхэд болон харилцагчтай холбоо барихад ашиглана. Гуравдагч этгээдэд хуваалцахгүй." },
      { heading: "3. Мэдээллийн аюулгүй байдал", body: "Таны өгөгдлийг Supabase платформд шифрлэгдсэн байдлаар хадгалдаг. Нууц үгийг буцаан унших боломжгүй хэлбэрт (hash) хувиргаж хадгалдаг тул бид ч харах боломжгүй." },
      { heading: "4. Мэдээлэл устгах", body: `Өөрийн бүртгэл болон мэдээллийг устгахыг хүсвэл ${PHONE_LIST} дугаарт холбогдоно уу.` },
      { heading: "5. Cookie", body: "Бид таны нэвтрэлтийн мэдээллийг браузерийн localStorage-д хадгалдаг. Энэ нь дахин нэвтрэхгүйгээр үйлчилгээг ашиглах боломж олгоно." },
    ],
  },
  about: {
    title: "Бидний тухай",
    content: [
      { heading: "hvrgelt.mn гэж юу вэ?", body: "hvrgelt.mn нь Дархан хотын анхны мобайл хүргэлтийн платформ юм. 2024 оноос эхлэн үйл ажиллагаагаа явуулж байна." },
      { heading: "Манай зорилго", body: "Дарханчуудад хурдан, найдвартай, хямд хүргэлтийн үйлчилгээг нэг дороос санал болгох. 30 секундэд захиалга өгч, 30 минутад хүлээж авна." },
      { heading: "Хамт олон", body: "Бид 30 гаруй мэргэшсэн хүргэгч, туршлагатай операторуудын хамт ажилладаг. Хотын аль ч цэгт хүргэнэ." },
      { heading: "Холбоо барих", body: `Утас: ${PHONE_LIST}\nБайршил: ${CITY}\nАжлын цаг: ${WORK_HOURS}` },
    ],
  },
  contact: {
    title: "Холбоо барих",
    content: [
      { heading: "Утас", body: `${PHONE_LIST}\nӨдөр бүр ${WORK_HOURS} цагт ажилладаг.` },
      { heading: "Байршил", body: `${CITY}, Монгол улс` },
      { heading: "Нийгмийн сүлжээ", body: `Facebook: ${short(SOCIAL.facebook)}\nInstagram: ${short(SOCIAL.instagram)}` },
      { heading: "Санал хүсэлт", body: "Үйлчилгээний чанарыг сайжруулахад туслах санал хүсэлтээ манай Facebook хуудсаар илгээнэ үү." },
    ],
  },
};

/** Үйлчилгээний нөхцөл, нууцлал, бидний тухай, холбоо барих */
export function LegalPage({ page, onBack }: { page: LegalKey; onBack: () => void }) {
  const p = PAGES[page];
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <main className="max-w-xl mx-auto px-6 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] space-y-[9px]">
        <div className="h-[50px] flex items-center gap-3">
          <button type="button" onClick={onBack} aria-label="Буцах" className={roundBtn}><ArrowLeft className="w-5 h-5" /></button>
          <Logo size="sm" />
        </div>
        <h1 className={`${titleCls} pb-1`}>{p.title}</h1>
        <OrderCard>
          {p.content.map((section) => (
            <section key={section.heading} className="px-4 py-4 space-y-1.5">
              <h2 className="text-[15px] leading-[19px] font-bold">{section.heading}</h2>
              <p className="text-[14px] leading-[21px] text-muted-foreground whitespace-pre-line">{section.body}</p>
            </section>
          ))}
        </OrderCard>
        <p className="pt-3 text-center text-[12px] leading-[16px] text-muted-foreground">© {new Date().getFullYear()} {SITE}</p>
      </main>
    </div>
  );
}
