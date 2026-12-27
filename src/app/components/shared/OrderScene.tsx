export type SceneKind = "pickup" | "price" | "payment" | "search" | "dropoff";

const SKIN = "#f3c6a0";
const BOX = "#c98a52";
const TAPE = "#a9703f";
const DARK = "#16181d";

/** Хайрцаг: зүүн дээд булангаас */
function Parcel({ x, y, s = 24 }: { x: number; y: number; s?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={s} height={s * 0.85} rx="3" fill={BOX} />
      <rect x={x + s * 0.4} y={y} width={s * 0.2} height={s * 0.85} fill={TAPE} />
    </g>
  );
}

/** Хайрцаг барьсан хүргэгч: хөл нь (0,0) */
function Walker() {
  return (
    <g>
      <g stroke="currentColor" strokeWidth="7" strokeLinecap="round">
        <path className="hv-leg-a" d="M0-32 -8-3" />
        <path className="hv-leg-b" d="M0-32 9-3" />
      </g>
      <rect x="-11" y="-64" width="22" height="36" rx="10" fill="var(--primary)" />
      <circle cx="1" cy="-75" r="10" fill={SKIN} />
      <path d="M-9.5-77a10.5 10.5 0 0 1 20 -1h6v3.5h-26z" fill="var(--primary)" />
      <Parcel x={13} y={-58} s={26} />
      <path d="M-2-54 6-41 20-41" stroke="var(--brand-strong)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </g>
  );
}

/** Мопедтой хүргэгч: дугуй нь y=0 дээр */
function Rider() {
  return (
    <g>
      <rect x="-45" y="-57" width="30" height="28" rx="5" fill="var(--primary)" />
      <path d="M-45-45h30" stroke="#fff" strokeOpacity=".55" strokeWidth="3" />
      <path d="M-34-20h30c8 0 13-3 16-11l5-14" stroke="var(--primary)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M17-45 28-12M12-47h11" stroke="currentColor" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M-7-32 6-29 4-17" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M-7-34 0-55" stroke="var(--brand-strong)" strokeWidth="16" strokeLinecap="round" />
      <path d="M1-53 15-46" stroke="var(--primary)" strokeWidth="6" strokeLinecap="round" />
      <circle cx="4" cy="-72" r="9.5" fill={SKIN} />
      <path d="M-7-72a11 11 0 0 1 22 0z" fill="currentColor" />
      {[-26, 29].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-9" r="9" fill="currentColor" />
          <circle cx={x} cy="-9" r="3.5" fill="var(--card)" />
        </g>
      ))}
    </g>
  );
}

function House() {
  return (
    <g>
      <rect x="-30" y="-78" width="60" height="78" rx="6" fill="var(--card)" stroke="currentColor" strokeOpacity=".18" strokeWidth="2" />
      <path d="M-36-76 0-98l36 22z" fill="var(--primary)" />
      <rect x="-13" y="-44" width="26" height="44" rx="3" fill="var(--primary)" fillOpacity=".85" />
      <circle cx="7" cy="-21" r="2.2" fill="#fff" />
      <rect x="-20" y="-66" width="12" height="12" rx="2" fill="currentColor" fillOpacity=".15" />
      <rect x="8" y="-66" width="12" height="12" rx="2" fill="currentColor" fillOpacity=".15" />
    </g>
  );
}

function Pin() {
  return (
    <g>
      <ellipse cx="0" cy="0" rx="13" ry="3.5" fill="currentColor" fillOpacity=".15" />
      <g className="hv-bob">
        <path d="M0-3C-13-20-19-29-19-39a19 19 0 0 1 38 0c0 10-6 19-19 36z" fill="var(--primary)" />
        <circle cx="0" cy="-39" r="7.5" fill="#fff" />
      </g>
    </g>
  );
}

function Handset() {
  return (
    <g>
      <rect x="-22" y="-82" width="44" height="82" rx="8" fill={DARK} stroke="currentColor" strokeOpacity=".25" strokeWidth="1.5" />
      <rect x="-18" y="-76" width="36" height="66" rx="4" fill="#fff" />
      <text x="0" y="-45" textAnchor="middle" fontSize="22" fontWeight="800" fill={DARK} fontFamily="var(--font-body)">₮</text>
      <rect x="-13" y="-31" width="26" height="12" rx="4" fill="var(--primary)" />
    </g>
  );
}

function Receipt({ done }: { done: boolean }) {
  return (
    <g>
      <path d="M-26-80h52V-4l-8.7-5-8.6 5L0-9l-8.7 5-8.6-5-8.7 5z" fill="var(--card)" stroke="currentColor" strokeOpacity=".18" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-16-66h32M-16-56h22" stroke="currentColor" strokeOpacity=".22" strokeWidth="4" strokeLinecap="round" />
      {done ? (
        <g className="hv-bob">
          <circle cx="0" cy="-33" r="14" fill="var(--success)" />
          <path d="m-6-33 4.5 4.5L7-38" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      ) : (
        <g fill="var(--primary)">
          <circle className="hv-dot" cx="-12" cy="-33" r="4" />
          <circle className="hv-dot" cx="0" cy="-33" r="4" />
          <circle className="hv-dot" cx="12" cy="-33" r="4" />
        </g>
      )}
    </g>
  );
}

const TITLE: Record<SceneKind, string> = {
  pickup: "Хүргэгч ачааг хаалганаас авч байна",
  price: "Оператор үнийг тогтоож байна",
  payment: "Утсаар төлбөр төлж байна",
  search: "Ойр байгаа хүргэгчийг хайж байна",
  dropoff: "Хүргэгч хүргэх цэг рүү явж байна",
};

/**
 * Алхам бүрийн жижиг хөдөлгөөнт дүрслэл. Зөвхөн SVG + CSS тул файл татахгүй,
 * өнгө нь сэдвийг (цайвар/харанхуй, хэрэглэгчийн сонгосон өнгө) дагана.
 * "Хөдөлгөөн багасгах" тохиргоотой утсанд хөдөлгөөнгүй харагдана (theme.css).
 */
export function OrderScene({ kind, compact = false, className = "" }: { kind: SceneKind; compact?: boolean; className?: string }) {
  const left = kind === "pickup" ? <Walker /> : kind === "dropoff" || kind === "search" ? <Rider /> : <Handset />;
  const right = kind === "pickup" ? <House /> : kind === "dropoff" ? <Pin /> : kind === "search" ? <Parcel x={-20} y={-36} s={42} /> : <Receipt done={kind === "payment"} />;
  return (
    <div className={`rounded-2xl bg-primary/10 overflow-hidden ${className}`}>
      <svg key={kind} viewBox="0 0 340 120" className={`block w-full text-foreground ${compact ? "h-24 md:h-[7.5rem]" : "h-[7.5rem]"}`} role="img" aria-label={TITLE[kind]}>
        <path d="M24 106h292" stroke="currentColor" strokeOpacity=".14" strokeWidth="3" strokeLinecap="round" />
        <path className="hv-dash" d="M136 78h82" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.1 12" />
        <g transform="translate(92 105)"><g className="hv-enter">{left}</g></g>
        <g transform="translate(256 105)">{right}</g>
      </svg>
    </div>
  );
}
