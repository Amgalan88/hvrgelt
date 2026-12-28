import { useEffect, useState } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { OrderCard, OrderRow, softBtn } from "./OrderCard";
import { pushConfigured, pushSupported, notificationPermission, subscribeToPush, isSubscribed, type PushRole } from "../../lib/push";
import { isIOS, isStandalone } from "../../lib/install";
import { InstallButton } from "./InstallApp";

type State = "hidden" | "off" | "ios-install" | "denied";

const COPY: Record<PushRole, { title: string; body: string }> = {
  customer: {
    title: "Явцаа мэдэгдлээр авах",
    body: "Үнэ гарах, хүргэгч томилогдох, ачаа ирэх үед утсанд тань мэдэгдэл очно.",
  },
  courier: {
    title: "Шинэ захиалгын мэдэгдэл",
    body: "Танд ойр захиалга гармагц апп хаалттай байсан ч утас дуугарна.",
  },
  operator: {
    title: "Шинэ захиалгын мэдэгдэл",
    body: "Шинэ захиалга орж ирэхэд апп хаалттай байсан ч мэдэгдэл ирнэ.",
  },
  superadmin: {
    title: "Шинэ хүргэгчийн мэдэгдэл",
    body: "Хүргэгч баримтаа бүрэн оруулмагц шалгуулахаар мэдэгдэл ирнэ.",
  },
};

/**
 * Push мэдэгдлийг хэрэгтэй мөчид нь санал болгоно. Асаалттай, тохиргоо
 * дутуу (VAPID түлхүүргүй), эсвэл дэмжихгүй хөтөч дээр юу ч харуулахгүй.
 * iPhone дээр мэдэгдэл зөвхөн суулгасан апп-д ирдэг тул суулгахыг санал болгоно.
 */
export function NotifyCard({ role, userId, hint = false }: { role: PushRole; userId: string; hint?: boolean }) {
  const [state, setState] = useState<State>("hidden");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!pushConfigured()) return;
      if (!pushSupported()) {
        if (alive && isIOS() && !isStandalone()) setState("ios-install");
        return;
      }
      if (notificationPermission() === "denied") {
        if (alive) setState("denied");
        return;
      }
      const on = await isSubscribed();
      if (alive) setState(on ? "hidden" : "off");
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function enable() {
    setBusy(true);
    setError("");
    try {
      await subscribeToPush(role, userId);
      setState("hidden");
    } catch (e) {
      if (notificationPermission() === "denied") setState("denied");
      else setError(e instanceof Error ? e.message : "Мэдэгдэл асааж чадсангүй.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "hidden") return null;

  const copy = COPY[role];
  return (
    <OrderCard>
      <OrderRow
        n={<BellRing className="w-3.5 h-3.5" strokeWidth={2.2} />}
        label={state === "denied" ? "Мэдэгдэл хаалттай байна" : copy.title}
        action={state === "ios-install" ? <InstallButton variant="soft" /> : state === "off" && (
          <button type="button" onClick={enable} disabled={busy} className={`${softBtn} min-w-[68px] ${hint ? "hv-next" : ""}`}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Асаах"}
          </button>
        )}
      >
        <span className="block text-[12px] leading-[16px] font-medium">
          {error ? <span className="text-destructive">{error}</span>
            : state === "denied" ? "Хөтчийн тохиргооноос энэ сайтад мэдэгдэл зөвшөөрнө үү."
            : state === "ios-install" ? "iPhone дээр мэдэгдэл авахын тулд апп-аа нүүр дэлгэцэндээ суулгана уу."
            : copy.body}
        </span>
      </OrderRow>
    </OrderCard>
  );
}
