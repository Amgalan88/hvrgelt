import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";

const ART = import.meta.glob<string>("../../../../assets/scenes/*.svg", { eager: true, query: "?url", import: "default" });
export const art = (name: string) => ART[`../../../../assets/scenes/${name}.svg`];

export type Motion = Pick<HTMLMotionProps<"div">, "style" | "initial" | "animate" | "transition" | "transformTemplate">;

/** Figma-гийн байрлалын хувиргалт дээр хөдөлгөөнийг нь нэмнэ */
export const withLayout = (_: unknown, generated: string) => `translate(0px) ${generated === "none" ? "" : generated}`;

// Гаднах хэсгийн хувиргалт дотор талынхад дамжихаас сэргийлнэ
const RESET = {
  "--motion-design-transform": "initial",
  "--motion-design-transform-inverse": "initial",
  "--motion-layout-transform": "translate(0px)",
} as CSSProperties;

/** Хөдөлгөөн багасгах тохиргоотой утсанд зураг хөдөлгөөнгүй харагдана */
export function Moving({ m, className, children }: { m: Motion; className: string; children?: ReactNode }) {
  const still = useReducedMotion();
  // Эхэндээ нуугдмал давхарга (төлбөр төлсний ✓ г.м.) нуугдсан хэвээр үлдэнэ
  if (still) return <div className={className} style={{ opacity: (m.initial as { opacity?: number } | undefined)?.opacity }}>{children}</div>;
  return <motion.div className={className} {...m} style={{ ...RESET, ...m.style } as Motion["style"]}>{children}</motion.div>;
}

const WIDTH = 340;

/** 340px өргөнтэй зургийг дэлгэцийн өргөнд тааруулж томруулна/жижигрүүлнэ */
export function Stage({ height, background, label, children }: { height: number; background: string; label: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => el.clientWidth && setScale(el.clientWidth / WIDTH);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      className="relative w-full overflow-hidden rounded-[18px]"
      style={{ aspectRatio: `${WIDTH} / ${height}`, background }}
    >
      <div aria-hidden className="absolute left-0 top-0 origin-top-left" style={{ width: WIDTH, height, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
