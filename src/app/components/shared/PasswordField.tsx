import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { PASSWORD_MIN } from "../../../../server/password";

/** Нууц үгийн талбар — хөтчийн нууц үг хадгалагч таньдаг autocomplete-тэй */
export function PasswordField({
  label, value, onChange, isNew = false, pin = false, error, autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  /** Шинээр тохируулж байна — хөтөч хүчтэй нууц үг санал болгоно */
  isNew?: boolean;
  /** Хуучин тоон PIN */
  pin?: boolean;
  error?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground block mb-1.5">{label}</label>
      <div className="relative">
        <input
          id={id}
          name={isNew ? "new-password" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          type={show ? "text" : "password"}
          inputMode={pin ? "numeric" : undefined}
          autoComplete={pin ? "off" : isNew ? "new-password" : "current-password"}
          autoCapitalize="none"
          spellCheck={false}
          autoFocus={autoFocus}
          aria-invalid={!!error}
          aria-describedby={error || isNew ? `${id}-note` : undefined}
          className="w-full min-h-[3.25rem] bg-card md:bg-background border border-border rounded-2xl pl-4 pr-13 text-base focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? "Нуух" : "Харуулах"}
          aria-pressed={show}
          className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          {show ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-note`} role="alert" className="text-xs text-destructive mt-2">{error}</p>
      ) : isNew ? (
        <p id={`${id}-note`} className="text-xs text-muted-foreground mt-2">Хамгийн багадаа {PASSWORD_MIN} тэмдэгт</p>
      ) : null}
    </div>
  );
}
