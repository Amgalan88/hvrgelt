import { useEffect, useState } from "react";

/** Компьютер, таблет эсэх. min: аль өргөнөөс (px) */
export function useIsDesktop(min = 768): boolean {
  const query = `(min-width: ${min}px)`;
  const [desk, setDesk] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setDesk(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return desk;
}
