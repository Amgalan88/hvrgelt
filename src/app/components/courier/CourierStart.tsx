import { Phone } from "lucide-react";
import { BottomBar } from "../shared/Bars";
import { FlowIcon } from "../shared/FlowIcon";
import { MenuRow } from "../shared/Menu";
import { OrderCard, OrderNotice, OrderRow, mainBtn, titleCls } from "../shared/OrderCard";
import { OrderScene } from "../shared/OrderScene";
import { StepPills } from "../shared/StepPills";
import { PHONES } from "../../lib/contact";
import { VEHICLE_REACH } from "../../lib/dispatch";

/** Шинэ хүргэгчийн зам: баримтаа оруулна → админ шалгана → ажилд гарна */
export const START_STEPS = ["Баримт", "Шалгалт", "Ажилд гарах"] as const;

/** Баталгаажаагүй хүргэгчийн "Ажил" дэлгэц */
export function CourierStart({ vehicle, missing, onOpenDocs }: {
  vehicle?: string;
  /** Дутуу заавал баримтын нэрс */
  missing: string[];
  onOpenDocs: () => void;
}) {
  const ready = missing.length === 0;
  const reach = VEHICLE_REACH[vehicle ?? ""];
  return (
    <>
      <StepPills steps={START_STEPS} current={ready ? 1 : 0} label="Хүргэгч болох алхам" />
      <OrderScene kind="pickup" />
      <h1 className={`${titleCls} pb-0.5`}>{ready ? "Админ шалгаж байна" : "Баримтаа оруулна уу"}</h1>
      <OrderCard>
        {ready ? (
          <OrderNotice title="Та хүлээхэд болно">Баримт бүрэн. Баталгаажмагц утсанд тань мэдэгдэнэ, апп-аа хааж болно.</OrderNotice>
        ) : (
          <>
            {missing.map((m, i) => <OrderRow key={m} n={i + 1} label="Дутуу" state={i === 0 ? "next" : undefined}>{m}</OrderRow>)}
            <OrderNotice>Оруулсны дараа админ шалгаж баталгаажуулна.</OrderNotice>
          </>
        )}
      </OrderCard>
      <OrderCard>
        {reach && (
          <OrderNotice title={vehicle === "явган" ? "Явган хүргэнэ" : "Дугуйгаар хүргэнэ"}>
            Танд {reach.pickupKm} км доторх, {reach.tripKm} км хүртэл замтай захиалга ирнэ.
          </OrderNotice>
        )}
        <MenuRow icon={Phone} label={<span className="tabular">{PHONES[0].label}</span>} sub="Асуух зүйл байвал залгаарай" href={`tel:${PHONES[0].tel}`} />
      </OrderCard>
      {!ready && (
        <BottomBar above>
          <button type="button" onClick={onOpenDocs} className={`${mainBtn} hv-next`}>Баримтаа оруулах <FlowIcon name="arrow" /></button>
        </BottomBar>
      )}
    </>
  );
}
