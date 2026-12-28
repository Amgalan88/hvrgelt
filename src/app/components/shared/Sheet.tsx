import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";

/** Нээлттэй цонхнууд. Esc, Tab зөвхөн хамгийн дээд талынхад үйлчилнэ */
const stack: symbol[] = [];
const FOCUSABLE = "a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex='-1'])";

/** Цонхны нийтлэг зан: Esc-ээр хаах, фокусыг дотор нь барих, хаахад буцаах, ард талыг гүйлгэхгүй */
export function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const me = Symbol();
    stack.push(me);
    document.body.style.overflow = "hidden";
    const before = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => {
      if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true });
    }, 40);
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me || !ref.current) return;
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
      if (!items.length) return;
      const at = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? at <= 0 : at === items.length - 1) {
        e.preventDefault();
        items[e.shiftKey ? items.length - 1 : 0].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(me), 1);
      if (!stack.length) document.body.style.overflow = "";
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [open]);
  return ref;
}

/**
 * Цонхны агуулга: хаагдах хөдөлгөөний үед сүүлийнх нь үлдэнэ. Хоёр дахь утга нь
 * нээх бүрд өөрчлөгддөг key тул маягт шинээр эхэлнэ.
 */
export function useLast<T>(value: T | null | undefined): [T | null, number] {
  const ref = useRef<{ last: T | null; open: boolean; n: number }>({ last: null, open: false, n: 0 });
  const open = value != null;
  if (open) {
    if (!ref.current.open) ref.current.n += 1;
    ref.current.last = value;
  }
  ref.current.open = open;
  return [ref.current.last, ref.current.n];
}

/** Дугуй 42px товч: буцах, хаах, цэс */
export const roundBtn =
  "shrink-0 w-[42px] h-[42px] rounded-full bg-card text-foreground flex items-center justify-center hover:bg-secondary transition-colors";

/**
 * Доороос гарах цонх (компьютер дээр голд). Гарчиг, хаах товч дээр нь,
 * үндсэн товч footer-т үргэлж харагдана.
 */
export function Sheet({
  open, onClose, title, subtitle, footer, darkFooter = false, wide = false, z = 50, children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  footer?: ReactNode;
  darkFooter?: boolean;
  wide?: boolean;
  z?: number;
  children?: ReactNode;
}) {
  const ref = useDialog(open, onClose);
  const id = useId();
  // body-д шууд зурна: бүдгэрүүлсэн толгой, хөдөлгөөнтэй хэсэг дотор fixed байрлал шилждэг
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center sm:p-4"
          style={{ zIndex: z }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={(e) => { e.stopPropagation(); onClose(); }}
        >
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={id}
            className={`bg-background text-foreground w-full ${wide ? "max-w-2xl" : "max-w-[440px]"} rounded-t-[22px] sm:rounded-[22px] max-h-[92dvh] flex flex-col overflow-hidden focus:outline-none`}
            initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }}
            transition={{ type: "spring", damping: 28, stiffness: 340 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 pl-6 pr-4 pt-4 pb-2">
              <div className="min-w-0 flex-1 pt-2">
                <h2 id={id} className="text-[20px] leading-[26px] tracking-[-0.02em] font-bold">{title}</h2>
                {subtitle && <div className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{subtitle}</div>}
              </div>
              <button type="button" onClick={onClose} aria-label="Хаах" className={roundBtn}><X className="w-5 h-5" /></button>
            </div>
            <div className={`min-h-0 px-6 pt-2 space-y-3 overflow-y-auto overscroll-contain ${footer ? "pb-4" : "pb-[max(1.5rem,env(safe-area-inset-bottom))]"}`}>
              {children}
            </div>
            {footer && (
              <div className={`px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] ${darkFooter ? "pay-bar text-white bg-[var(--pay)]" : "bg-card border-t border-border"}`}>{footer}</div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
