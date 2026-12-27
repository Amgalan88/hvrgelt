import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { X, Volume2 } from "lucide-react";
import { softBtn } from "./OrderCard";
import { VOICE_MAX_SEC, blobToDataUrl, uploadVoice, voiceMimeType, voicePlayUrl, voiceRecordable } from "../../lib/voice";
import { formatElapsed } from "./PayBar";

/** Хаягаа амаар тайлбарлах: бичих → сонсох → дахин бичих / арилгах */
export function VoiceRecorder({
  value, onChange,
}: {
  value: string | null;
  onChange: Dispatch<SetStateAction<string | null>>;
}) {
  const [phase, setPhase] = useState<"idle" | "asking" | "recording">("idle");
  const [sec, setSec] = useState(0);
  const [error, setError] = useState("");
  const recRef = useRef<MediaRecorder | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      // Бичиж байхдаа дараагийн алхам руу шилжвэл бичлэг нь хадгалагдана
      if (recRef.current?.state === "recording") recRef.current.stop();
    };
  }, []);

  useEffect(() => {
    if (phase !== "recording") return;
    const started = Date.now();
    const t = setInterval(() => {
      const s = (Date.now() - started) / 1000;
      setSec(Math.min(s, VOICE_MAX_SEC));
      if (s >= VOICE_MAX_SEC) stop();
    }, 200);
    return () => clearInterval(t);
  }, [phase]);

  function stop() {
    if (recRef.current?.state === "recording") recRef.current.stop();
  }

  async function start() {
    setError("");
    if (!voiceRecordable()) {
      setError("Энэ хөтөч дуу бичихийг дэмжихгүй байна. Хаягаа бичгээр оруулна уу.");
      return;
    }
    setPhase("asking");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      const name = (e as DOMException)?.name;
      setError(
        name === "NotFoundError"
          ? "Микрофон олдсонгүй. Хаягаа бичгээр оруулна уу."
          : name === "NotAllowedError"
            ? "Микрофоны зөвшөөрөл өгөөгүй байна. Хөтчийн тохиргооноос зөвшөөрнө үү."
            : "Микрофоныг нээж чадсангүй. Дахин оролдоно уу.",
      );
      setPhase("idle");
      return;
    }
    const release = () => stream.getTracks().forEach((t) => t.stop());
    if (!alive.current) return release();
    try {
      const rec = new MediaRecorder(stream, { mimeType: voiceMimeType(), audioBitsPerSecond: 32000 });
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      rec.onstop = async () => {
        release();
        recRef.current = null;
        if (alive.current) setPhase("idle");
        const blob = new Blob(parts, { type: rec.mimeType || "audio/webm" });
        if (!blob.size) {
          if (alive.current) setError("Дуу бичигдсэнгүй. Дахин оролдоно уу.");
          return;
        }
        // Эхлээд бичлэгийг өөрийг нь хадгална (захиалга илгээхэд хүлээхгүй),
        // байршуулж дуусмагц богино холбоосоор солино
        const local = await blobToDataUrl(blob);
        onChange(local);
        const url = await uploadVoice(blob);
        if (url) onChange((cur) => (cur === local ? url : cur));
      };
      recRef.current = rec;
      rec.start();
      setSec(0);
      setPhase("recording");
    } catch {
      release();
      setPhase("idle");
      setError("Энэ хөтөч дуу бичихийг дэмжихгүй байна. Хаягаа бичгээр оруулна уу.");
    }
  }

  const recording = phase === "recording";
  return (
    <div className="py-2.5 last:pb-0">
      <div className="flex items-center justify-between gap-2.5">
        <p className="text-base">Дуут мессеж{!value && <span className="text-[13px] text-muted-foreground"> · Заавал биш</span>}</p>
        <button type="button" onClick={recording ? stop : start} disabled={phase === "asking"} className={softBtn}>
          {recording ? "Зогсоох" : value ? "Дахин бичих" : "Бичих"}
        </button>
      </div>
      {value && !recording && (
        <div className="mt-1.5 flex items-center gap-1">
          <audio controls preload="metadata" src={value.startsWith("data:") ? value : voicePlayUrl(value)} className="flex-1 min-w-0 h-11" aria-label="Бичсэн дуут мессеж" />
          <button type="button" onClick={() => onChange(null)} aria-label="Дуут мессеж арилгах" className="shrink-0 w-11 h-11 flex items-center justify-center text-muted-foreground hover:text-destructive">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <p className={`text-[13px] ${error ? "text-destructive" : "text-muted-foreground"} ${recording || error ? "mt-2" : ""}`} role="status">
        {recording ? <>Бичиж байна <span className="tabular font-bold text-foreground">{formatElapsed(sec)}</span>. Дээд тал нь {VOICE_MAX_SEC} секунд.</> : error}
      </p>
    </div>
  );
}

/** Захиалгын дуут тайлбарыг сонсох: хүргэгч, оператор, захиалагч */
export function VoicePlayer({ url, label }: { url?: string | null; label: string }) {
  if (!url) return null;
  return (
    <div className="rounded-xl bg-primary/10 px-3 py-2 space-y-1.5">
      <p className="text-xs font-semibold text-primary flex items-center gap-1.5"><Volume2 className="w-4 h-4" /> {label}</p>
      <audio controls preload="none" src={voicePlayUrl(url)} className="w-full h-10" aria-label={label} />
    </div>
  );
}
