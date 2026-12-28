import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { useDialog } from "./Sheet";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** Улаан товч: буцаах боломжгүй үйлдэлд */
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Чухал үйлдлийн өмнө асуух цонх. Бүх үүрэгт нэг ижил */
export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel = "Болих", destructive = true, onConfirm, onClose }: ConfirmDialogProps) {
  const ref = useDialog(open, onClose);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[110] bg-black/50 flex items-center justify-center px-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={(e) => { e.stopPropagation(); onClose(); }}
        >
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-label={title}
            className="bg-background text-foreground rounded-[22px] p-5 w-full max-w-[340px] focus:outline-none"
            initial={{ scale: 0.96 }} animate={{ scale: 1 }} exit={{ scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[19px] leading-[25px] tracking-[-0.02em] font-bold">{title}</p>
            {body && <div className="mt-1.5 text-[14px] leading-[20px] text-muted-foreground">{body}</div>}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={onClose} className="flex-1 min-h-12 px-3 rounded-[14px] bg-secondary text-primary text-[14px] leading-[18px] font-bold hover:bg-primary/15 transition-colors">{cancelLabel}</button>
              <button
                type="button"
                onClick={() => { onConfirm(); onClose(); }}
                className={`flex-1 min-h-12 px-3 rounded-[14px] text-[14px] leading-[18px] font-bold hover:opacity-90 transition-opacity ${destructive ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
