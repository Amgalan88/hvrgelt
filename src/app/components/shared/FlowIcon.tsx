import arrow from "../../../assets/flow/arrow.svg?url";
import back from "../../../assets/flow/back.svg?url";
import check from "../../../assets/flow/check.svg?url";
import checkSmall from "../../../assets/flow/check-small.svg?url";
import clock from "../../../assets/flow/clock.svg?url";
import mic from "../../../assets/flow/mic.svg?url";
import origin from "../../../assets/flow/origin.svg?url";
import shield from "../../../assets/flow/shield.svg?url";

const ICONS = {
  arrow: [arrow, 19], back: [back, 20], check: [check, 19], checkSmall: [checkSmall, 12],
  clock: [clock, 15], mic: [mic, 18], origin: [origin, 20], shield: [shield, 18],
} as const;

/** Figma загварын дүрс, өөрийнх нь хэмжээгээр. Өнгийг бичвэрээс авдаг тул харанхуй горимд ч зохино */
export function FlowIcon({ name }: { name: keyof typeof ICONS }) {
  const [src, size] = ICONS[name];
  const mask = `url("${src}") center / ${size}px ${size}px no-repeat`;
  return <span aria-hidden className="block shrink-0 bg-current" style={{ width: size, height: size, mask, WebkitMask: mask }} />;
}
