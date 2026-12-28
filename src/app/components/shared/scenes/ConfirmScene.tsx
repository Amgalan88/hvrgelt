// Figma загвараас (pkevS7RtVZSV01XMkEgtUL, 18:52) шууд авсан зураг, хөдөлгөөн. Гараар засахгүй.
import { Moving, Stage, art, withLayout, type Motion } from "./stage";

const M: Record<string, Motion> = {
  // 18:2363
  "18:2363": { initial: { opacity: 0, }, animate: { opacity: [0, 0, 1, 1], }, transition: { opacity: { duration: 7.97, times: [0, 0.0427, 0.0665, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "linear"], repeat: Infinity }, } },
  // 18:2373
  "18:2373": { style: { transformOrigin: '50% 50%' }, initial: { opacity: 0, rotate: 0, x: 0, y: 0, }, animate: { opacity: [0, 0, 1, 1, 0, 0], rotate: [0, 0, -8, 4, 0, 0], x: [0, 0, 71, 150, 150], y: [0, 0, -5, 0, 0], }, transition: { opacity: { duration: 7.97, times: [0, 0.069, 0.0903, 0.1932, 0.2108, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", [0.5, 0, 0.5, 1], "easeOut", "linear"], repeat: Infinity }, rotate: { duration: 7.97, times: [0, 0.0715, 0.1117, 0.1669, 0.1957, 1], ease: [[0.5, 0, 0.5, 1], "easeInOut", "easeInOut", "easeInOut", "linear"], repeat: Infinity }, x: { duration: 7.97, times: [0, 0.0715, 0.1355, 0.1957, 1], ease: [[0.5, 0, 0.5, 1], "easeInOut", "easeOut", "linear"], repeat: Infinity }, y: { duration: 7.97, times: [0, 0.0715, 0.1355, 0.1957, 1], ease: [[0.5, 0, 0.5, 1], "easeInOut", "easeInOut", "linear"], repeat: Infinity }, }, transformTemplate: withLayout },
  // 18:2398
  "18:2398": { style: { transformOrigin: '50% 50%' }, initial: { opacity: 0, scale: 0.82, }, animate: { opacity: [0, 0, 1, 1], scale: [0.82, 0.82, 1.08, 1, 1], }, transition: { opacity: { duration: 7.97, times: [0, 0.192, 0.2133, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "linear"], repeat: Infinity }, scale: { duration: 7.97, times: [0, 0.1907, 0.2171, 0.2384, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "easeInOut", "linear"], repeat: Infinity }, }, transformTemplate: withLayout },
  // 18:2411
  "18:2411": { style: { transformOrigin: '50% 50%' }, initial: { opacity: 0, y: 2, }, animate: { opacity: [0, 0, 0.85, 0, 0], y: [2, 2, -4, -4], }, transition: { opacity: { duration: 7.97, times: [0, 0.187, 0.2108, 0.2585, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "easeInOut", "linear"], repeat: Infinity }, y: { duration: 7.97, times: [0, 0.187, 0.2585, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "linear"], repeat: Infinity }, }, transformTemplate: withLayout },
  // 18:2422
  "18:2422": { style: { transformOrigin: '50% 50%' }, initial: { opacity: 0, scale: 0.66, y: 4, }, animate: { opacity: [0, 0, 1, 1], scale: [0.66, 0.66, 1.12, 1, 1], y: [4, 4, 0, 0], }, transition: { opacity: { duration: 7.97, times: [0, 0.261, 0.2823, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "linear"], repeat: Infinity }, scale: { duration: 7.97, times: [0, 0.261, 0.2961, 0.3225, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "easeInOut", "linear"], repeat: Infinity }, y: { duration: 7.97, times: [0, 0.261, 0.3061, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "linear"], repeat: Infinity }, }, transformTemplate: withLayout },
  // 18:2441
  "18:2441": { initial: { opacity: 0, }, animate: { opacity: [0, 0, 1, 1], }, transition: { opacity: { duration: 7.97, times: [0, 0.0514, 0.064, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "linear"], repeat: Infinity }, } },
  // 18:2451
  "18:2451": { initial: { opacity: 0, }, animate: { opacity: [0, 0, 1, 1], }, transition: { opacity: { duration: 7.97, times: [0, 0.197, 0.2095, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "linear"], repeat: Infinity }, } },
  // 18:2461
  "18:2461": { initial: { opacity: 0, }, animate: { opacity: [0, 0, 1, 1], }, transition: { opacity: { duration: 7.97, times: [0, 0.2748, 0.2873, 1], ease: [[0.5, 0, 0.5, 1], "easeOut", "linear"], repeat: Infinity }, } },
};

/** Төлбөр, оффис, баталгаажуулалт */
export function ConfirmScene({ amount }: { amount?: number | null }) {
  return (
    <Stage height={120} background="#e8f0e4" label="Төлбөр, оффис, баталгаажуулалт">
          <div className="absolute h-[96px] left-[174px] overflow-clip top-0 w-[156px]">
            <div className="absolute h-[96px] left-0 top-0 w-[156px]">
              <div className="absolute h-[96px] left-0 overflow-clip top-0 w-[156px]">
                <div className="absolute inset-[52.08%_12.71%_19.79%_73.72%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("e97ee11d3cd2a477")} />
                </div>
                <div className="absolute inset-[51.04%_19.23%_19.79%_55.77%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("c9dfafaefb7a1d53")} />
                </div>
                <div className="absolute inset-[40.63%_26.28%_41.67%_64.74%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("cb0993c7e369747c")} />
                </div>
                <div className="absolute bottom-[36.46%] left-[62.82%] right-[25.64%] top-1/2">
                  <div className="absolute inset-[0_0_-3.85%_0]">
                    <img alt="" className="block max-w-none size-full" src={art("09bd7890ad835371")} />
                  </div>
                </div>
                <div className="absolute inset-[18.6%_20.01%_49.79%_58.33%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("7fe69a745a73f033")} />
                </div>
                <div className="absolute inset-[20.55%_22.37%_53.33%_65.77%]">
                  <div className="absolute inset-[-4.59%_0_0_0]">
                    <img alt="" className="block max-w-none size-full" src={art("eb3f5be2e37cda7d")} />
                  </div>
                </div>
                <div className="absolute inset-[76.04%_8.97%_7.29%_8.33%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("41b6533b82191fea")} />
                </div>
                <div className="absolute inset-[66.67%_67.95%_20.31%_21.15%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("2a6180d0e6221abb")} />
                </div>
                <div className="absolute inset-[39.25%_62.18%_29.27%_14.74%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("97a9965463d2024d")} />
                </div>
                <div className="absolute inset-[76.04%_43.59%_19.79%_35.26%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("d4748a0560df3feb")} />
                </div>
                <div className="absolute inset-[56.25%_23.99%_21.67%_47.13%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("de174658e75c63f2")} />
                </div>
              </div>
            </div>
          </div>
          <div className="absolute h-[80px] left-[29px] top-[8px] w-[55px]">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("6dcce306b26761df")} />
          </div>
          <p className="[word-break:break-word] absolute font-semibold leading-[normal] left-[38px] not-italic text-[#205740] text-[9.6px] top-[29px] whitespace-nowrap">
            {amount ? `${amount.toLocaleString()} ₮` : "— ₮"}
          </p>
          <div className="absolute h-[12px] left-[50px] top-[52px] w-[13px]">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("85e355c5f5933e7d")} />
          </div>
          <Moving className="absolute h-[21px] left-[39px] top-[48px] w-[35px]" m={M["18:2363"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("4221005f5809422b")} />
          </Moving>
          <div className="absolute h-[5px] left-[88px] top-[55px] w-[109px]">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("8aed92d10d4a1b16")} />
          </div>
          <Moving className="absolute h-[19px] left-[64px] top-[47px] w-[16px]" m={M["18:2373"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("ec95305f75022eb8")} />
          </Moving>
          <Moving className="absolute h-[16px] left-[208px] top-[48px] w-[23px]" m={M["18:2398"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("05612b17611659a9")} />
          </Moving>
          <Moving className="absolute h-[14px] left-[195px] top-[34px] w-[26px]" m={M["18:2411"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("57340461c46051ee")} />
          </Moving>
          <Moving className="absolute left-[290px] size-[29px] top-[9px]" m={M["18:2422"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("13a7ecfa19711666")} />
          </Moving>
          <div className="absolute bg-[#c9d9c4] h-px left-[12px] top-[94px] w-[316px]" />
          <div className="absolute left-[14px] size-[9px] top-[103px]">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("97773d7ea599840c")} />
          </div>
          <Moving className="absolute left-[14px] size-[9px] top-[103px]" m={M["18:2441"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("7ae75e3af8a1828b")} />
          </Moving>
          <p className="[word-break:break-word] absolute font-semibold leading-[normal] left-[28px] not-italic text-[#385a46] text-[9.5px] top-[101px] whitespace-nowrap">
            Төлбөр төлсөн
          </p>
          <div className="absolute left-[110px] size-[9px] top-[103px]">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("97773d7ea599840c")} />
          </div>
          <Moving className="absolute left-[110px] size-[9px] top-[103px]" m={M["18:2451"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("7d5dd492c618d8fa")} />
          </Moving>
          <p className="[word-break:break-word] absolute font-semibold leading-[normal] left-[124px] not-italic text-[#385a46] text-[9.5px] top-[101px] whitespace-nowrap">
            Оффист мэдэгдсэн
          </p>
          <div className="absolute left-[222px] size-[9px] top-[103px]">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("97773d7ea599840c")} />
          </div>
          <Moving className="absolute left-[222px] size-[9px] top-[103px]" m={M["18:2461"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("88c461b6ff14435d")} />
          </Moving>
          <p className="[word-break:break-word] absolute font-semibold leading-[normal] left-[236px] not-italic text-[#385a46] text-[9.5px] top-[101px] whitespace-nowrap">
            Захиалга батлагдсан
          </p>
        
    </Stage>
  );
}
