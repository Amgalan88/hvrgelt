import { useEffect, useState } from "react";

const DESKTOP_MQ = "(min-width: 768px)";

/** Компьютер, таблет (md+): газрын зураг бүтэн дэлгэцээр, самбар баруун талд */
export function useIsDesktop(): boolean {
  const [desk, setDesk] = useState(() => typeof window !== "undefined" && window.matchMedia(DESKTOP_MQ).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MQ);
    const on = () => setDesk(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desk;
}
