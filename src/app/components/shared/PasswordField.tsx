import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { PASSWORD_MIN } from "../../../../server/password";
import { fieldCls } from "./Field";

/** Нууц үгийн талбар. Хөтчийн нууц үг хадгалагч таньдаг autocomplete-тэй */
export function PasswordField({
  label, value, onChange, isNew = false, pin = false, error, autoFocus, next = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  /** Шинээр тохируулж байна: хөтөч хүчтэй нууц үг санал болгоно */
  isNew?: boolean;
  /** Хуучин тоон PIN */
  pin?: boolean;
  error?: string;
  autoFocus?: boolean;
  /** Яг одоо бөглөх талбар */
  next?: boolean;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] leading-[17px] font-bold">{label}</label>
      <div className={`relative rounded-[12px] ${next ? "hv-next hv-next-field" : ""}`}>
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
          className={`${fieldCls} pr-12`}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? "Нуух" : "Харуулах"}
          aria-pressed={show}
          className="absolute right-0.5 top-0.5 w-11 h-11 flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          {show ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-note`} role="alert" className="text-[12px] leading-[16px] font-medium text-destructive">{error}</p>
      ) : isNew ? (
        <p id={`${id}-note`} className="text-[12px] leading-[16px] text-muted-foreground">Хамгийн багадаа {PASSWORD_MIN} тэмдэгт</p>
      ) : null}
    </div>
  );
}
