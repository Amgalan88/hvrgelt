import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { pushConfigured, pushSupported, notificationPermission, subscribeToPush, unsubscribeFromPush, isSubscribed, type PushRole } from "../../lib/push";
import { Switch } from "./Field";
import { MenuRow } from "./Menu";

/** Мэдэгдэл асаах мөр. Тохируулаагүй (VAPID түлхүүргүй) бол юу ч харуулахгүй */
export function PushRow({ role, userId, sub }: { role: PushRole; userId: string; sub: string }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    isSubscribed().then(setOn);
  }, []);

  if (!pushConfigured()) return null;
  const blocked = !pushSupported() ? "Энэ хөтөч мэдэгдэл дэмждэггүй." : notificationPermission() === "denied" ? "Хориглогдсон байна. Хөтчийн тохиргооноос энэ сайтад зөвшөөрнө үү." : "";

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (on) await unsubscribeFromPush();
      else await subscribeToPush(role, userId);
      setOn(!on);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <MenuRow
      icon={Bell}
      label="Мэдэгдэл"
      sub={blocked || (error ? <span className="text-destructive">{error}</span> : sub)}
      right={blocked ? <span /> : <Switch on={on} onChange={toggle} disabled={busy} label="Мэдэгдэл" />}
    />
  );
}
