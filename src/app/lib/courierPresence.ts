// Операторт хүргэгчийн төлөв, сүүлийн байршлыг ойлгомжтой харуулах дүрэм.
import type { Order } from "../components/shared/types";
import type { CourierLocation } from "./geo";

/** Үүнээс хуучин байршлыг "одоо тэнд байгаа" гэж үзэхгүй (dispatch.ts-тэй ижил) */
export const PRESENCE_FRESH_MS = 10 * 60_000;
/** Амарч буй хүргэгчийн үүнээс хуучин байршлыг газрын зурагт харуулахгүй */
const RESTING_ON_MAP_MS = 12 * 60 * 60_000;

export type PresenceStatus = "working" | "busy" | "resting" | "unverified";

export const PRESENCE_LABEL: Record<PresenceStatus, string> = {
  working: "Ажилд гарсан",
  busy: "Хүргэлттэй",
  resting: "Амарч байна",
  unverified: "Баталгаажаагүй",
};

export interface Presence {
  status: PresenceStatus;
  /** Сүүлийн байршил (огт илгээгээгүй бол байхгүй) */
  loc?: CourierLocation;
  /** Байршил сүүлийн 10 минутад шинэчлэгдсэн */
  fresh: boolean;
  /** Газрын зурагт харуулах эсэх */
  onMap: boolean;
}

export function courierPresence(
  c: { id: string; available: boolean; verified?: boolean },
  orders: Pick<Order, "courierId" | "status">[],
  loc: CourierLocation | undefined,
  now = Date.now(),
): Presence {
  // couriers.available нь захиалга авахад false болдог тул "завгүй"-г захиалгаас нь тогтооно
  const busy = orders.some((o) => o.courierId === c.id && (o.status === "томилогдсон" || o.status === "авсан"));
  const status: PresenceStatus = busy ? "busy" : c.verified === false ? "unverified" : c.available ? "working" : "resting";
  const age = loc ? now - new Date(loc.updatedAt).getTime() : Infinity;
  const active = status === "busy" || status === "working";
  return { status, loc, fresh: age <= PRESENCE_FRESH_MS, onMap: !!loc && (active || age <= RESTING_ON_MAP_MS) };
}

const ORDER: Record<PresenceStatus, number> = { working: 0, busy: 1, resting: 2, unverified: 3 };

/** Томилох жагсаалт: ажилд гарсан нь эхэнд, дотроо авах цэгт ойр нь эхэнд */
export function byAssignPriority(a: { status: PresenceStatus; km: number | null }, b: { status: PresenceStatus; km: number | null }): number {
  return ORDER[a.status] - ORDER[b.status] || (a.km ?? 1e9) - (b.km ?? 1e9);
}
