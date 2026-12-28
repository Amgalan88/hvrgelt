import { useId, type ReactNode } from "react";

/** Бичих талбар бүр ижил (Figma): input, textarea, select */
export const fieldCls =
  "hv-field block w-full min-h-12 rounded-[12px] border border-[var(--field-border)] bg-input-background px-3 py-2.5 text-[15px] leading-5 font-medium placeholder:text-muted-foreground placeholder:font-normal focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

/** Нэр, талбар, доод тайлбар эсвэл алдаа. children нь id-г авч талбараа зурна */
export function Field({
  label, optional = false, hint, error, next = false, children,
}: {
  label: string;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  /** Яг одоо бөглөх талбар: заагч лугшина */
  next?: boolean;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] leading-[17px] font-bold">{label}</label>
        {optional && <span className="text-[11px] leading-[14px] font-medium text-muted-foreground">Заавал биш</span>}
      </div>
      <div className={`space-y-1.5 rounded-[12px] ${next ? "hv-next hv-next-field" : ""}`}>{children(id)}</div>
      {error ? <p role="alert" className="text-[12px] leading-[16px] font-medium text-destructive">{error}</p>
        : hint && <p className="text-[12px] leading-[16px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Асаах, унтраах. Харагдах хэмжээнээсээ том талбайд дарагдана */
export function Switch({ on, onChange, label, disabled = false, hint = false }: { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean; hint?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative shrink-0 w-[52px] h-8 rounded-full p-[3px] transition-colors after:absolute after:-inset-2 disabled:opacity-50 ${on ? "bg-primary" : "bg-switch-background"} ${hint ? "hv-next" : ""}`}
    >
      <span className={`block w-[26px] h-[26px] rounded-full shadow-sm transition-transform ${on ? "translate-x-5 bg-primary-foreground" : "bg-white"}`} />
    </button>
  );
}
