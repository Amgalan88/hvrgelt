import { DEFAULT_TARIFF, TARIFF_SETTINGS_KEY, parseTariff, type Tariff } from "../../lib/pricing";
import { authLookup, authAdminSet, authAdminReset, authAdminPhone } from "../../lib/authApi";
import type { Vehicle } from "../../lib/vehicles";
import { createMockInvoice, type QpayBank } from "../../lib/mockQpay";
import { useState, useCallback, useEffect } from "react";
import type { Order, OrderStatus, CourierUser, CourierDocs, PartnerProduct, OrderRating, BasketItem } from "./types";
import type { Partner, PartnerCategory } from "../customer/partners";
import { supabase } from "../../lib/supabase";
import { packNote, unpackNote } from "../../lib/voiceNote";
import { normalizePhone } from "../../lib/phone";

export interface FeedbackRow {
  id: string;
  orderId?: string;
  phone: string;
  message: string;
  createdAt: string;
  handled: boolean;
}

/** createPayment-ийн буцаалт */
/** Шинэ захиалга — autoPriced бол үнийг байршлаар бодсон (оператор тавихгүй) */
export type NewOrder = Omit<Order, "id" | "createdAt" | "status"> & { autoPriced?: boolean };

export interface PaymentIntent {
  provider: string;
  manual: boolean;
  /** payments хүснэгтийн id — "Төлбөрөө шалгах"-д сервер дээр шалгуулна */
  paymentId?: string;
  invoiceId?: string;
  qrText?: string;
  qrImage?: string;
  checkoutUrl?: string;
  /** QPay-ийн urls[] — банк бүрийн апп руу орох холбоос */
  banks?: QpayBank[];
  /** Туршилтын QPay — жинхэнэ мөнгө шилжихгүй */
  test?: boolean;
  /** Онлайн төлбөр үүсгэж чадаагүй шалтгаан (manual=true үед) */
  error?: string;
}

// ── Auth method types ─────────────────────────────────────────────────
/** pass = өөрийн нууц үг, password = админ өгсөн, pin/pattern = хуучин */
export type AuthMethod = "pass" | "password" | "reset" | "pin" | "pattern";

export interface AccountLookup {
  authMethod: AuthMethod;
}

// ── Static account types ──────────────────────────────────────────────
export interface OperatorAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  phone: string;
  authMethod: AuthMethod;
  authKey: string;
  createdAt: string;
  active: boolean;
}

export interface CourierAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  phone: string;
  authMethod: AuthMethod;
  authKey: string;
  vehicle: Vehicle;
  available: boolean;
  rating: number;
  totalDeliveries: number;
  todayDeliveries: number;
  createdAt: string;
  active: boolean;
  // Migration 12 — баримт бичиг
  photoUrl?: string;
  licensePhotoUrl?: string;
  licenseNo?: string;
  licenseClass?: string;
  licenseExpiry?: string;
  carPhotoUrl?: string;
  plate?: string;
  verified: boolean;
  verifiedAt?: string;
}

export interface CustomerAccount {
  id: string;
  name: string;
  phone: string;
  authMethod: AuthMethod;
  authKey: string;
  createdAt: string;
}

// ── Superadmin (программ дотор тодорхойлогдсон) ────────────────────────
/** Нууц багана (password, auth_key)-гүй — migration 22 эдгээрийг хэнд ч уншуулахгүй */
const COURIER_COLS =
  "id, name, username, phone, auth_method, vehicle, available, rating, total_deliveries, today_deliveries, created_at, active, photo_url, license_class, license_expiry, car_photo_url, plate, verified_at, verified";
const PARTNER_COLS = "id, name, category, emoji, address, detail, area, active, created_at, image, phone, auth_method, payment_qr_url, lat, lng";

// Супер админы утас, нууц үг зөвхөн сервер дээр (Vercel: SUPERADMIN_PHONE,
// SUPERADMIN_PASSWORD) — апп-ын кодонд байхгүй.

// ── Helpers ───────────────────────────────────────────────────────────
function nowTime() {
  const d = new Date();
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
}
function etaTime(mins: number) {
  const d = new Date();
  d.setMinutes(d.getMinutes() + mins);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
}
function newId() {
  return "id-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
}

/** Migration ажиллуулаагүйгээс багана олдохгүй байгаа алдаа эсэх */
function isMissingColumn(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST204" || /column .* does not exist|Could not find the/i.test(error.message ?? "");
}

// ── Row ↔ camelCase mappers ───────────────────────────────────────────
function rowToOrder(r: any): Order {
  const { note, from: fromVoiceUrl, to: toVoiceUrl } = unpackNote(r.package_note);
  return {
    id: r.id,
    fromAddress: r.from_address,
    toAddress: r.to_address,
    fromDetail: r.from_detail,
    toDetail: r.to_detail,
    handToHand: r.hand_to_hand ?? undefined,
    searchingSince: r.searching_since ?? undefined,
    fromLat: r.from_lat ?? undefined,
    fromLng: r.from_lng ?? undefined,
    toLat: r.to_lat ?? undefined,
    toLng: r.to_lng ?? undefined,
    packageNote: note,
    fromVoiceUrl,
    toVoiceUrl,
    serviceId: r.service_id ?? undefined,
    subServiceId: r.sub_service_id ?? undefined,
    cargoPhotoUrl: r.cargo_photo_url ?? undefined,
    weightKg: r.weight_kg != null ? Number(r.weight_kg) : undefined,
    fragile: r.fragile ?? false,
    urgent: r.urgent ?? false,
    paymentStatus: r.payment_status ?? "хүлээгдэж байна",
    paymentMethod: r.payment_method ?? undefined,
    paidAt: r.paid_at ?? undefined,
    basket: Array.isArray(r.basket) ? (r.basket as BasketItem[]) : [],
    basketTotal: r.basket_total ?? 0,
    partnerId: r.partner_id ?? undefined,
    price: r.price,
    distance: Number(r.distance),
    status: r.status as OrderStatus,
    createdAt: r.created_at,
    insertedAt: r.inserted_at ?? undefined,
    courierId: r.courier_id ?? undefined,
    courierName: r.courier_name ?? undefined,
    courierPhone: r.courier_phone ?? undefined,
    eta: r.eta ?? undefined,
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    customerId: r.customer_id,
    assignedAt: r.assigned_at ?? undefined,
    pickedUpAt: r.picked_up_at ?? undefined,
    deliveredAt: r.delivered_at ?? undefined,
  };
}

function rowToCourier(r: any): CourierAccount {
  return {
    id: r.id,
    name: r.name,
    username: r.username,
    password: r.password,
    phone: r.phone,
    authMethod: r.auth_method,
    authKey: r.auth_key,
    vehicle: r.vehicle,
    available: r.available ?? true,
    rating: Number(r.rating),
    totalDeliveries: r.total_deliveries,
    todayDeliveries: r.today_deliveries,
    createdAt: r.created_at,
    active: r.active ?? true,
    photoUrl: r.photo_url ?? undefined,
    licensePhotoUrl: r.license_photo_url ?? undefined,
    licenseNo: r.license_no ?? undefined,
    licenseClass: r.license_class ?? undefined,
    licenseExpiry: r.license_expiry ?? undefined,
    carPhotoUrl: r.car_photo_url ?? undefined,
    plate: r.plate ?? undefined,
    verified: r.verified ?? false,
    verifiedAt: r.verified_at ?? undefined,
  };
}

function rowToProduct(r: any): PartnerProduct {
  return {
    id: r.id,
    partnerId: r.partner_id,
    name: r.name,
    price: r.price,
    unit: r.unit ?? "ш",
    imageUrl: r.image_url ?? undefined,
    inStock: r.in_stock ?? true,
    sort: r.sort ?? 0,
  };
}

function rowToRating(r: any): OrderRating {
  return {
    orderId: r.order_id,
    courierId: r.courier_id ?? undefined,
    customerId: r.customer_id ?? undefined,
    score: r.score,
    comment: r.comment ?? undefined,
    createdAt: r.created_at,
  };
}

function rowToPartner(r: any): Partner {
  return {
    id: r.id,
    name: r.name,
    category: r.category as PartnerCategory,
    emoji: r.emoji,
    address: r.address,
    detail: r.detail ?? "",
    area: r.area ?? "",
    image: r.image ?? undefined,
    phone: r.phone ?? undefined,
    paymentQrUrl: r.payment_qr_url ?? undefined,
    lat: r.lat ?? undefined,
    lng: r.lng ?? undefined,
  };
}

function rowToCustomer(r: any): CustomerAccount {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    authMethod: r.auth_method,
    authKey: r.auth_key,
    createdAt: r.created_at,
  };
}

function rowToOperator(r: any): OperatorAccount {
  return {
    id: r.id,
    name: r.name,
    username: r.username,
    password: r.password,
    phone: r.phone,
    authMethod: r.auth_method,
    authKey: r.auth_key,
    createdAt: r.created_at,
    active: r.active ?? true,
  };
}

// ── Main store hook ───────────────────────────────────────────────────
export function useStore() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [operatorAccounts, setOperatorAccounts] = useState<OperatorAccount[]>([]);
  const [courierAccounts, setCourierAccounts] = useState<CourierAccount[]>([]);
  const [customerAccounts, setCustomerAccounts] = useState<CustomerAccount[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [products, setProducts] = useState<PartnerProduct[]>([]);
  const [ratings, setRatings] = useState<OrderRating[]>([]);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [bankInfo, setBankInfo] = useState<string>("");
  /** migration 22 ажилласан — DB хаалттай, Supabase session заавал */
  const [authRequired, setAuthRequired] = useState(false);
  /** Захиалга авч эхэлсэн эсэх — нээлтийн өмнө хаалттай (settings.orders_open = "1" бол нээлттэй) */
  const [ordersOpen, setOrdersOpenState] = useState(false);
  const [tariff, setTariff] = useState<Tariff>(DEFAULT_TARIFF);
  const [loading, setLoading] = useState(true);

  // ── Initial load + realtime subscriptions ──────────────────────────
  const refreshOrders = useCallback(async () => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .order("inserted_at", { ascending: false });
    if (data) setOrders(data.map(rowToOrder));
  }, []);

  const refreshCouriers = useCallback(async () => {
    const { data } = await supabase
      .from("couriers")
      .select(COURIER_COLS)
      .order("created_at", { ascending: true });
    if (!data) return;
    // Үнэмлэхний зураг, дугаар — зөвхөн админ ба хүргэгч өөрөө (migration 22-ийн
    // courier_private_docs). Функц байхгүй бол (migration-ээс өмнө) шууд уншина.
    let priv: { id: string; license_photo_url?: string; license_no?: string }[] | null = null;
    const rpc = await supabase.rpc("courier_private_docs");
    if (!rpc.error) priv = rpc.data;
    else {
      const direct = await supabase.from("couriers").select("id, license_photo_url, license_no");
      priv = direct.data;
    }
    const byId = new Map((priv ?? []).map((r) => [r.id, r]));
    setCourierAccounts(data.map((r: Record<string, unknown>) => rowToCourier({ ...r, ...(byId.get(r.id as string) ?? {}) })));
  }, []);

  const refreshOperators = useCallback(async () => {
    const { data } = await supabase
      .from("operators")
      .select("id, name, username, phone, auth_method, created_at, active")
      .order("created_at", { ascending: true });
    if (data) setOperatorAccounts(data.map(rowToOperator));
  }, []);

  const refreshCustomers = useCallback(async () => {
    const { data } = await supabase
      .from("customers")
      .select("id, name, phone, auth_method, created_at")
      .order("created_at", { ascending: false });
    if (data) setCustomerAccounts(data.map(rowToCustomer));
  }, []);

  const refreshPartners = useCallback(async () => {
    const { data } = await supabase
      .from("partners")
      .select(PARTNER_COLS)
      .eq("active", true)
      .order("created_at", { ascending: true });
    if (data) setPartners(data.map(rowToPartner));
  }, []);

  const refreshProducts = useCallback(async () => {
    const { data } = await supabase
      .from("partner_products")
      .select("*")
      .order("sort", { ascending: true });
    if (data) setProducts(data.map(rowToProduct));
  }, []);

  const refreshRatings = useCallback(async () => {
    const { data } = await supabase
      .from("order_ratings")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setRatings(data.map(rowToRating));
  }, []);

  const refreshFeedback = useCallback(async () => {
    const { data } = await supabase
      .from("feedback")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) {
      setFeedback(
        data.map((r: any) => ({
          id: r.id,
          orderId: r.order_id ?? undefined,
          phone: r.phone,
          message: r.message,
          createdAt: r.created_at,
          handled: r.handled ?? false,
        })),
      );
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    const { data } = await supabase.from("settings").select("key, value").in("key", ["bank_info", TARIFF_SETTINGS_KEY, "auth_required", "orders_open"]);
    for (const row of data ?? []) {
      if (row.key === "bank_info") setBankInfo(row.value ?? "");
      if (row.key === "auth_required") setAuthRequired(row.value === "1");
      if (row.key === "orders_open") setOrdersOpenState(row.value === "1");
      if (row.key === TARIFF_SETTINGS_KEY) setTariff(parseTariff(row.value));
    }
  }, []);

  /** Захиалга нээлттэй эсэхийг серверээс дахин уншина */
  const checkOrdersOpen = useCallback(async (): Promise<boolean> => {
    const { data } = await supabase.from("settings").select("value").eq("key", "orders_open").limit(1);
    const open = data?.[0]?.value === "1";
    if (data) setOrdersOpenState(open);
    return open;
  }, []);

  // Нэвтрэх, гарах үед өгөгдлөө шинээр ачаална — DB хаалттай үед эрх нь өөрчлөгдөнө
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        void Promise.all([refreshOrders(), refreshCouriers(), refreshOperators(), refreshCustomers(), refreshPartners(), refreshProducts(), refreshRatings(), refreshFeedback()]);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [refreshOrders, refreshCouriers, refreshOperators, refreshCustomers, refreshPartners, refreshProducts, refreshRatings, refreshFeedback]);

  useEffect(() => {
    Promise.all([refreshOrders(), refreshCouriers(), refreshOperators(), refreshCustomers(), refreshPartners(), refreshProducts(), refreshRatings(), refreshFeedback(), refreshSettings()]).finally(() => setLoading(false));

    const ordersChannel = supabase
      .channel("orders-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        refreshOrders();
      })
      .subscribe();

    const couriersChannel = supabase
      .channel("couriers-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "couriers" }, () => {
        refreshCouriers();
      })
      .subscribe();

    const partnersChannel = supabase
      .channel("partners-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "partners" }, () => {
        refreshPartners();
      })
      .subscribe();

    // Арын апп-аас буцаж ирэхэд тохиргоо (захиалга нээлттэй эсэх, тариф) шинэчлэгдэнэ
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshSettings();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(ordersChannel);
      supabase.removeChannel(couriersChannel);
      supabase.removeChannel(partnersChannel);
    };
  }, [refreshOrders, refreshCouriers, refreshOperators, refreshCustomers, refreshPartners, refreshProducts, refreshRatings, refreshFeedback, refreshSettings]);

  // ── Couriers view-model (зөвхөн active) ─────────────────────────────
  const couriers: CourierUser[] = courierAccounts
    .filter((c) => c.active)
    .map(({ id, name, phone, vehicle, available, rating, totalDeliveries, todayDeliveries, verified }) => ({
      id,
      name,
      phone,
      vehicle,
      available,
      rating,
      totalDeliveries,
      todayDeliveries,
      verified,
    }));

  // ── Phone-based auth lookup (DB) ────────────────────────────────────
  // Сүлжээ тасрах/Supabase түр нойрсох үед алдаа "бүртгэлгүй" гэж
  // андуураад дахин бүртгүүлэх шаардлагатай мэт харагдахаас сэргийлж,
  // алдааг зааж throw хийнэ — LoginPage үүнийг "олдсонгүй"-гээс ялгаж харна.
  const resolveByPhone = useCallback(async (rawPhone: string): Promise<AccountLookup | null> => {
    // Сервер хайна — нууц үг, нэр, үүрэг апп руу ирэхгүй
    const r = await authLookup(normalizePhone(rawPhone));
    // Зөвхөн сервер тодорхой "олдсонгүй" гэвэл бүртгүүлэх рүү — 404 (локал vite dev-д /api байхгүй),
    // 403/429, JSON биш хариу зэргийг "бүртгэлгүй" гэж андуурвал бүртгэлтэй хүнээс нэр асууна
    if (r.status !== 200 || typeof r.found !== "boolean") throw new Error(r.error ?? "network");
    if (!r.found) return null;
    return { authMethod: (r.authMethod ?? "password") as AuthMethod };
  }, []);

  // ── Orders ──────────────────────────────────────────────────────────
  //
  // Захиалгын урсгал:
  //   шинэ → үнэ батлах (оператор үнэ тогтоов)
  //        → төлбөр хүлээж байна (үйлчлүүлэгч үнийг зөвшөөрөв)
  //        → жолооч хайж байна (төлбөр орлоо)
  //        → томилогдсон → авсан → хүргэгдсэн
  //
  const addOrder = useCallback(
    async (order: NewOrder): Promise<string> => {
      // Migration 11-13, 17 ажиллуулаагүй DB дээр ч захиалга үүсэх ёстой тул
      // шинэ баганууд тусад нь, алдаа гарвал хасагдана.
      const base = {
        from_address: order.fromAddress,
        to_address: order.toAddress,
        from_detail: order.fromDetail,
        to_detail: order.toDetail,
        package_note: packNote(order.packageNote, { from: order.fromVoiceUrl, to: order.toVoiceUrl }),
        price: order.price,
        distance: order.distance,
        // Байршлаар шууд үнэ бодсон бол оператор хүлээхгүй, шууд төлбөр рүү
        status: order.autoPriced && order.price > 0 ? "төлбөр хүлээж байна" : "шинэ",
        created_at: nowTime(),
        courier_id: order.courierId ?? null,
        courier_name: order.courierName ?? null,
        courier_phone: order.courierPhone ?? null,
        eta: order.eta ?? null,
        customer_name: order.customerName,
        customer_phone: order.customerPhone,
        customer_id: order.customerId,
      };
      const extra = {
        service_id: order.serviceId ?? null,
        sub_service_id: order.subServiceId ?? null,
        cargo_photo_url: order.cargoPhotoUrl ?? null,
        weight_kg: order.weightKg ?? null,
        fragile: order.fragile ?? false,
        urgent: order.urgent ?? false,
        basket: order.basket ?? [],
        basket_total: order.basketTotal ?? 0,
        partner_id: order.partnerId ?? null,
      };
      // Газрын зураг дээрх цэг (migration 19) — байхгүй бол координатгүйгээр хадгална
      const geo = {
        from_lat: order.fromLat ?? null,
        from_lng: order.fromLng ?? null,
        to_lat: order.toLat ?? null,
        to_lng: order.toLng ?? null,
      };
      // Гараас гарт (migration 20) — байхгүй бол дараагийн оролдлогод хасагдана
      const v20 = { hand_to_hand: order.handToHand ?? false };
      let { data, error } = await supabase.from("orders").insert({ ...base, ...extra, ...geo, ...v20 }).select("id").single();
      if (error && isMissingColumn(error)) {
        ({ data, error } = await supabase.from("orders").insert({ ...base, ...extra, ...geo }).select("id").single());
      }
      if (error && isMissingColumn(error)) {
        ({ data, error } = await supabase.from("orders").insert({ ...base, ...extra }).select("id").single());
      }
      if (error && isMissingColumn(error)) {
        ({ data, error } = await supabase.from("orders").insert(base).select("id").single());
      }
      if (error) throw error;
      await refreshOrders();
      return data!.id;
    },
    [refreshOrders],
  );

  /** Оператор үнэ тогтоов — жолооч хараахан томилогдоогүй */
  const operatorSetPrice = useCallback(
    async (orderId: string, price: number) => {
      await supabase
        .from("orders")
        .update({ status: "үнэ батлах", price: Math.max(5000, Math.round(price)) })
        .eq("id", orderId);
      await refreshOrders();
    },
    [refreshOrders],
  );

  /** Үйлчлүүлэгч үнийг зөвшөөрөв → төлбөр хүлээнэ */
  const confirmOrder = useCallback(
    async (orderId: string) => {
      await supabase.from("orders").update({ status: "төлбөр хүлээж байна" }).eq("id", orderId);
      await refreshOrders();
    },
    [refreshOrders],
  );

  /**
   * Төлбөр баталгаажлаа → жолооч хайж эхэлнэ.
   * Онлайн төлбөрийг api/payments.ts (Byl webhook) баталгаажуулж энэ
   * талбаруудыг шинэчилнэ; энд аппын талын төлөвийг зөөнө.
   */
  const markOrderPaid = useCallback(
    async (orderId: string, method: string) => {
      await supabase
        .from("orders")
        .update({
          status: "жолооч хайж байна",
          payment_status: "төлөгдсөн",
          payment_method: method,
          paid_at: nowTime(),
        })
        .eq("id", orderId);
      await supabase.from("payments").update({ status: "paid", paid_at: new Date().toISOString() }).eq("order_id", orderId).eq("status", "pending");
      await refreshOrders();
    },
    [refreshOrders],
  );

  /**
   * "Төлбөрөө шалгах" — төлбөр орсон эсэхийг СЕРВЕР (api/payments.ts) нь
   * Byl/QPay-ээс өөрөө лавлаж шалгана. Апп өөрөө "төлөгдсөн" гэж тэмдэглэхгүй.
   */
  const checkPayment = useCallback(
    async (paymentId: string, opts?: { test?: boolean }): Promise<boolean> => {
      // Туршилтын нэхэмжлэхийг жинхэнэ провайдер руу шалгуулахгүй — DB-ээс л уншина
      if (!opts?.test) {
        try {
          const res = await fetch("/api/payments?action=check", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paymentId }),
          });
          if (res.ok && (await res.json())?.paid) {
            await refreshOrders();
            return true;
          }
        } catch {
          /* сервер хүрэхгүй — доор DB-ээс уншина */
        }
      }
      const { data } = await supabase.from("payments").select("status").eq("id", paymentId).single();
      await refreshOrders();
      return data?.status === "paid";
    },
    [refreshOrders],
  );

  /** Төлбөр орсны дараа оператор жолооч хуваарилна */
  const assignCourier = useCallback(
    async (orderId: string, courierId: string, price?: number) => {
      const cr = courierAccounts.find((c) => c.id === courierId);
      if (!cr) return;
      await supabase.from("couriers").update({ available: false }).eq("id", courierId);
      const patch: any = {
        status: "томилогдсон",
        courier_id: courierId,
        courier_name: cr.name,
        courier_phone: cr.phone,
        eta: etaTime(30),
        assigned_at: nowTime(),
      };
      if (price != null) patch.price = Math.max(5000, Math.round(price));
      await supabase.from("orders").update(patch).eq("id", orderId);
      await Promise.all([refreshOrders(), refreshCouriers()]);
    },
    [courierAccounts, refreshOrders, refreshCouriers],
  );

  /**
   * Хүргэгч санал дээр "Авах" дарсан. Нөхцөлтэй шинэчлэлт — зөвхөн
   * "хүргэгч хайж байна" төлөвтэй, хэн ч аваагүй захиалгыг л авна. Хоёр
   * хүргэгч зэрэг дарвал DB нэгийг нь л зөвшөөрнө. true = амжилттай авсан.
   */
  const claimOrder = useCallback(
    async (orderId: string, courierId: string): Promise<boolean> => {
      const cr = courierAccounts.find((c) => c.id === courierId);
      if (!cr) return false;
      const order = orders.find((o) => o.id === orderId);
      const { data, error } = await supabase
        .from("orders")
        .update({
          status: "томилогдсон",
          courier_id: courierId,
          courier_name: cr.name,
          courier_phone: cr.phone,
          eta: etaTime(order?.urgent ? 20 : 30),
          assigned_at: nowTime(),
        })
        .eq("id", orderId)
        .eq("status", "жолооч хайж байна")
        .is("courier_id", null)
        .select("id");
      if (error) throw error;
      const won = (data?.length ?? 0) === 1;
      if (won) await supabase.from("couriers").update({ available: false }).eq("id", courierId);
      await Promise.all([refreshOrders(), refreshCouriers()]);
      return won;
    },
    [courierAccounts, orders, refreshOrders, refreshCouriers],
  );

  /** Хүргэгч ажилд гарах / амрах — ажилд гарсан үед л санал ирнэ */
  const setCourierOnline = useCallback(
    async (courierId: string, online: boolean) => {
      await supabase.from("couriers").update({ available: online }).eq("id", courierId);
      await refreshCouriers();
    },
    [refreshCouriers],
  );

  const cancelOrder = useCallback(
    async (orderId: string) => {
      const order = orders.find((o) => o.id === orderId);
      if (order?.courierId) {
        await supabase.from("couriers").update({ available: true }).eq("id", order.courierId);
      }
      await supabase.from("orders").update({ status: "цуцлагдсан", courier_id: null, courier_name: null, courier_phone: null, eta: null }).eq("id", orderId);
      await Promise.all([refreshOrders(), refreshCouriers()]);
    },
    [orders, refreshOrders, refreshCouriers],
  );

  const updateBankInfo = useCallback(
    async (value: string) => {
      const { error } = await supabase.from("settings").upsert({ key: "bank_info", value });
      if (error) throw error;
      setBankInfo(value);
    },
    [],
  );

  /** Супер админ: захиалга авч эхлэх / түр зогсоох */
  const setOrdersOpen = useCallback(async (open: boolean) => {
    const { error } = await supabase.from("settings").upsert({ key: "orders_open", value: open ? "1" : "0" });
    if (error) throw error;
    setOrdersOpenState(open);
  }, []);

  /** Шууд үнийн тариф (супер админ) */
  const updateTariff = useCallback(async (t: Tariff) => {
    const { error } = await supabase.from("settings").upsert({ key: TARIFF_SETTINGS_KEY, value: JSON.stringify(t) });
    if (error) throw error;
    setTariff(t);
  }, []);

  const courierUpdateStatus = useCallback(
    async (orderId: string, status: "авсан" | "хүргэгдсэн") => {
      const order = orders.find((o) => o.id === orderId);
      if (status === "авсан") {
        await supabase.from("orders").update({ status, picked_up_at: nowTime(), eta: etaTime(20) }).eq("id", orderId);
      } else {
        await supabase.from("orders").update({ status, delivered_at: nowTime() }).eq("id", orderId);
        if (order?.courierId) {
          const cr = courierAccounts.find((c) => c.id === order.courierId);
          if (cr) {
            await supabase
              .from("couriers")
              .update({ available: true, today_deliveries: cr.todayDeliveries + 1, total_deliveries: cr.totalDeliveries + 1 })
              .eq("id", cr.id);
          }
        }
      }
      await Promise.all([refreshOrders(), refreshCouriers()]);
    },
    [orders, courierAccounts, refreshOrders, refreshCouriers],
  );

  // ── Төлбөр ──────────────────────────────────────────────────────────
  /**
   * Нэхэмжлэх үүсгэнэ. Сервер (api/payments.ts, Vercel) дээр Byl эсвэл
   * QPay-ийн түлхүүр тохируулсан бол онлайн төлбөр; тохируулаагүй (501),
   * эсвэл сервер хүрэхгүй бол дансаар шилжүүлэх горим.
   * VITE_PAYMENT_PROVIDER=manual — онлайн төлбөрийг албаар унтраана.
   */
  const createPayment = useCallback(
    async (orderId: string, amount: number, opts?: { test?: boolean }): Promise<PaymentIntent> => {
      const provider = (import.meta.env.VITE_PAYMENT_PROVIDER as string | undefined)?.trim();

      // Туршилтын QPay — Edge Function, гэрээ шаардахгүй. payments мөрийг
      // жинхэнэтэй ижилээр үүсгэж, provider-ийг "qpay-test" гэж тэмдэглэнэ.
      if (opts?.test || provider === "mock") {
        const inv = createMockInvoice(orderId, amount);
        const paymentId = `pay-${orderId}-${Date.now()}`;
        await supabase.from("payments").insert({
          id: paymentId,
          order_id: orderId,
          provider: "qpay-test",
          invoice_id: inv.invoiceId,
          amount,
          status: "pending",
          qr_text: inv.qrText,
          created_at: new Date().toISOString(),
        });
        return {
          provider: "qpay",
          manual: false,
          test: true,
          paymentId,
          invoiceId: inv.invoiceId,
          qrText: inv.qrText,
          qrImage: inv.qrImage,
          banks: inv.banks,
        };
      }

      // Зөвхөн онлайн (Byl — QPay, карт). Дансаар шилжүүлэх горим хаалттай —
      // үүсгэж чадахгүй бол захиалагчид дахин оролдох / оператортой холбогдохыг санал болгоно.
      let error = "Онлайн төлбөр түр ажиллахгүй байна.";
      {
        try {
          const res = await fetch("/api/payments?action=create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data?.checkoutUrl || data?.qrImage) {
              return {
                provider: data.provider,
                manual: false,
                paymentId: data.paymentId,
                qrText: data.qrText,
                qrImage: data.qrImage,
                checkoutUrl: data.checkoutUrl,
                banks: data.banks,
              };
            }
          }
          const body = await res.json().catch(() => null);
          if (body?.error) error = body.error;
        } catch {
          error = "Сүлжээний алдаа гарлаа. Интернэтээ шалгаад дахин оролдоно уу.";
        }
      }
      return { provider: "unavailable", manual: true, error };
    },
    [refreshOrders],
  );

  // ── Үнэлгээ ─────────────────────────────────────────────────────────
  const rateOrder = useCallback(
    async (orderId: string, score: number, comment?: string) => {
      const order = orders.find((o) => o.id === orderId);
      await supabase.from("order_ratings").upsert({
        order_id: orderId,
        courier_id: order?.courierId ?? null,
        customer_id: order?.customerId ?? null,
        score: Math.min(5, Math.max(1, Math.round(score))),
        comment: comment?.trim() || null,
        created_at: new Date().toISOString(),
      });
      await Promise.all([refreshRatings(), refreshCouriers()]);
    },
    [orders, refreshRatings, refreshCouriers],
  );

  // ── Санал хүсэлт ────────────────────────────────────────────────────
  const submitFeedback = useCallback(
    async (data: { phone: string; message: string; orderId?: string }) => {
      const id = "fb-" + newId();
      const { error } = await supabase.from("feedback").insert({
        id,
        order_id: data.orderId ?? null,
        phone: normalizePhone(data.phone),
        message: data.message.trim(),
        created_at: new Date().toISOString(),
      });
      if (error) throw error;
      // И-мэйл рүү дамжуулах нь сонголттой — функц тохируулаагүй бол чимээгүй өнгөрнө
      try {
        await supabase.functions.invoke("send-feedback-email", { body: { id, ...data } });
      } catch {
        /* send-feedback-email тохируулаагүй байна */
      }
      await refreshFeedback();
    },
    [refreshFeedback],
  );

  const setFeedbackHandled = useCallback(
    async (id: string, handled: boolean) => {
      const { error } = await supabase.from("feedback").update({ handled }).eq("id", id);
      if (error) throw error;
      await refreshFeedback();
    },
    [refreshFeedback],
  );

  // ── Superadmin: нууц үгээ мартсан хэрэглэгчийнхийг цэвэрлэх ─
  // Дараагийн нэвтрэлт дээр хэрэглэгч SMS-ээр
  // баталгаажуулаад шинэ нууц үгээ тохируулна.
  const resetCustomerAuth = useCallback(
    async (id: string) => {
      const r = await authAdminReset(id);
      if (!r.ok) throw new Error(r.error ?? "Цэвэрлэж чадсангүй");
      await refreshCustomers();
    },
    [refreshCustomers],
  );

  // ── Superadmin: operator CRUD ───────────────────────────────────────
  const addOperator = useCallback(
    async (data: { name: string; username: string; password: string; phone: string }) => {
      const id = newId();
      const { error } = await supabase.from("operators").insert({
        id,
        name: data.name,
        username: data.username,
        password: "",
        phone: data.phone,
        auth_method: "password",
        auth_key: "",
        created_at: new Date().toISOString().slice(0, 10),
        active: true,
      });
      if (error) throw error;
      const r = await authAdminSet("operators", id, data.password);
      if (!r.ok) throw new Error(r.error ?? "Нууц үг тохируулж чадсангүй");
      await refreshOperators();
    },
    [refreshOperators],
  );

  const updateOperator = useCallback(
    async (id: string, data: Partial<Omit<OperatorAccount, "id">>) => {
      const patch: any = {};
      if (data.name !== undefined) patch.name = data.name;
      if (data.username !== undefined) patch.username = data.username;
      if (data.phone !== undefined) patch.phone = data.phone;
      if (data.active !== undefined) patch.active = data.active;
      if (Object.keys(patch).length) {
        const { error } = await supabase.from("operators").update(patch).eq("id", id);
        if (error) throw error;
      }
      if (data.password) {
        const r = await authAdminSet("operators", id, data.password);
        if (!r.ok) throw new Error(r.error ?? "Нууц үг тохируулж чадсангүй");
      }
      await refreshOperators();
    },
    [refreshOperators],
  );

  const deleteOperator = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("operators").delete().eq("id", id);
      if (error) throw error;
      await refreshOperators();
    },
    [refreshOperators],
  );

  // ── Superadmin: courier CRUD ────────────────────────────────────────
  const addCourier = useCallback(
    async (data: { name: string; username: string; password: string; phone: string; vehicle: CourierAccount["vehicle"] }) => {
      const id = newId();
      const { error } = await supabase.from("couriers").insert({
        id,
        name: data.name,
        username: data.username,
        password: "",
        phone: data.phone,
        auth_method: "password",
        auth_key: "",
        vehicle: data.vehicle,
        available: true,
        rating: 5.0,
        total_deliveries: 0,
        today_deliveries: 0,
        created_at: new Date().toISOString().slice(0, 10),
        active: true,
      });
      if (error) throw error;
      const r = await authAdminSet("couriers", id, data.password);
      if (!r.ok) throw new Error(r.error ?? "Нууц үг тохируулж чадсангүй");
      await refreshCouriers();
    },
    [refreshCouriers],
  );

  const updateCourier = useCallback(
    async (id: string, data: Partial<Omit<CourierAccount, "id">>) => {
      const patch: any = {};
      if (data.name !== undefined) patch.name = data.name;
      if (data.username !== undefined) patch.username = data.username;
      // Дугаарыг клиентээс биш сервер солино — баталгаажуулалт цэвэрлэгдэнэ
      if (data.phone !== undefined) {
        const r = await authAdminPhone(id, data.phone);
        if (!r.ok) throw new Error(r.error ?? "Дугаар солигдсонгүй");
      }
      if (data.vehicle !== undefined) patch.vehicle = data.vehicle;
      if (data.available !== undefined) patch.available = data.available;
      if (data.rating !== undefined) patch.rating = data.rating;
      if (data.totalDeliveries !== undefined) patch.total_deliveries = data.totalDeliveries;
      if (data.todayDeliveries !== undefined) patch.today_deliveries = data.todayDeliveries;
      if (data.active !== undefined) patch.active = data.active;
      if (Object.keys(patch).length) {
        const { error } = await supabase.from("couriers").update(patch).eq("id", id);
        if (error) throw error;
      }
      if (data.password) {
        const r = await authAdminSet("couriers", id, data.password);
        if (!r.ok) throw new Error(r.error ?? "Нууц үг тохируулж чадсангүй");
      }
      await refreshCouriers();
    },
    [refreshCouriers],
  );

  const deleteCourier = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("couriers").delete().eq("id", id);
      if (error) throw error;
      await refreshCouriers();
    },
    [refreshCouriers],
  );

  // ── Жолоочийн баримт бичиг (migration 12) ──────────────────────────
  /** Жолооч өөрийн баримт бичгээ оруулах/солих */
  const updateCourierDocs = useCallback(
    async (id: string, docs: CourierDocs) => {
      const patch: any = {};
      if (docs.photoUrl !== undefined) patch.photo_url = docs.photoUrl;
      if (docs.licensePhotoUrl !== undefined) patch.license_photo_url = docs.licensePhotoUrl;
      if (docs.licenseNo !== undefined) patch.license_no = docs.licenseNo;
      if (docs.licenseClass !== undefined) patch.license_class = docs.licenseClass;
      if (docs.licenseExpiry !== undefined) patch.license_expiry = docs.licenseExpiry;
      if (docs.carPhotoUrl !== undefined) patch.car_photo_url = docs.carPhotoUrl;
      if (docs.plate !== undefined) patch.plate = docs.plate;
      // Хэрэгсэл сольсон бол шаардах баримт өөрчлөгдөнө — дахин шалгуулна
      if (docs.vehicle !== undefined) {
        patch.vehicle = docs.vehicle;
        patch.verified = false;
        patch.verified_at = null;
        patch.available = false;
      }
      const { error } = await supabase.from("couriers").update(patch).eq("id", id);
      if (error) throw error;
      await refreshCouriers();
    },
    [refreshCouriers],
  );

  /** Супер админ баримтыг шалгаад баталгаажуулна */
  const verifyCourier = useCallback(
    async (id: string, verified: boolean) => {
      const { error } = await supabase
        .from("couriers")
        .update({ verified, verified_at: verified ? new Date().toISOString().slice(0, 10) : null })
        .eq("id", id);
      if (error) throw error;
      await refreshCouriers();
    },
    [refreshCouriers],
  );

  // ── Партнёрын бараа (migration 17) ──────────────────────────────────
  const addProduct = useCallback(
    async (data: Omit<PartnerProduct, "id">) => {
      const { error } = await supabase.from("partner_products").insert({
        id: "pp-" + newId(),
        partner_id: data.partnerId,
        name: data.name,
        price: data.price,
        unit: data.unit,
        image_url: data.imageUrl ?? null,
        in_stock: data.inStock,
        sort: data.sort,
        created_at: new Date().toISOString().slice(0, 10),
      });
      if (error) throw error;
      await refreshProducts();
    },
    [refreshProducts],
  );

  const updateProduct = useCallback(
    async (id: string, data: Partial<Omit<PartnerProduct, "id" | "partnerId">>) => {
      const patch: any = {};
      if (data.name !== undefined) patch.name = data.name;
      if (data.price !== undefined) patch.price = data.price;
      if (data.unit !== undefined) patch.unit = data.unit;
      if ("imageUrl" in data) patch.image_url = data.imageUrl ?? null;
      if (data.inStock !== undefined) patch.in_stock = data.inStock;
      if (data.sort !== undefined) patch.sort = data.sort;
      const { error } = await supabase.from("partner_products").update(patch).eq("id", id);
      if (error) throw error;
      await refreshProducts();
    },
    [refreshProducts],
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("partner_products").delete().eq("id", id);
      if (error) throw error;
      await refreshProducts();
    },
    [refreshProducts],
  );

  /** Партнёрын нэвтрэх эрх + газартаа төлөх QR */
  const updatePartnerAccess = useCallback(
    async (id: string, data: { phone?: string; authKey?: string; paymentQrUrl?: string }) => {
      const patch: any = {};
      if (data.phone !== undefined) patch.phone = normalizePhone(data.phone);
      if (data.paymentQrUrl !== undefined) patch.payment_qr_url = data.paymentQrUrl;
      if (Object.keys(patch).length) {
        const { error } = await supabase.from("partners").update(patch).eq("id", id);
        if (error) throw error;
      }
      if (data.authKey) {
        const r = await authAdminSet("partners", id, data.authKey);
        if (!r.ok) throw new Error(r.error ?? "Нууц үг тохируулж чадсангүй");
      }
      await refreshPartners();
    },
    [refreshPartners],
  );

  // ── Superadmin: partner CRUD ────────────────────────────────────────
  const addPartner = useCallback(
    async (data: Omit<Partner, "id">) => {
      const { error } = await supabase.from("partners").insert({
        id: "p-" + newId(),
        name: data.name,
        category: data.category,
        emoji: data.emoji,
        address: data.address,
        detail: data.detail,
        area: data.area,
        image: data.image ?? null,
        active: true,
        created_at: new Date().toISOString().slice(0, 10),
      });
      if (error) throw error;
      await refreshPartners();
    },
    [refreshPartners],
  );

  const updatePartner = useCallback(
    async (id: string, data: Partial<Omit<Partner, "id">>) => {
      // Зургийг хассан бол null бичнэ (undefined утгыг Supabase алгасдаг)
      const { error } = await supabase.from("partners").update("image" in data ? { ...data, image: data.image ?? null } : data).eq("id", id);
      if (error) throw error;
      await refreshPartners();
    },
    [refreshPartners],
  );

  /** Газрын байршлыг газрын зураг дээр заана (migration 20) */
  const setPartnerLocation = useCallback(
    async (id: string, pos: { lat: number; lng: number } | null) => {
      const { error } = await supabase.from("partners").update({ lat: pos?.lat ?? null, lng: pos?.lng ?? null }).eq("id", id);
      if (error) throw new Error(isMissingColumn(error) ? "Эхлээд supabase/migrations/20.sql-ийг ажиллуулна уу." : error.message);
      await refreshPartners();
    },
    [refreshPartners],
  );

  const deletePartner = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("partners").delete().eq("id", id);
      if (error) throw error;
      await refreshPartners();
    },
    [refreshPartners],
  );

  return {
    orders,
    couriers,
    partners,
    products,
    ratings,
    feedback,
    bankInfo,
    authRequired,
    ordersOpen,
    setOrdersOpen,
    checkOrdersOpen,
    tariff,
    loading,
    operatorAccounts,
    courierAccounts,
    customerAccounts,
    addOrder,
    operatorSetPrice,
    assignCourier,
    confirmOrder,
    markOrderPaid,
    createPayment,
    checkPayment,
    cancelOrder,
    courierUpdateStatus,
    rateOrder,
    submitFeedback,
    setFeedbackHandled,
    updateCourierDocs,
    verifyCourier,
    addProduct,
    updateProduct,
    deleteProduct,
    updatePartnerAccess,
    updateBankInfo,
    updateTariff,
    addOperator,
    updateOperator,
    deleteOperator,
    addCourier,
    updateCourier,
    deleteCourier,
    addPartner,
    updatePartner,
    setPartnerLocation,
    claimOrder,
    setCourierOnline,
    deletePartner,
    resolveByPhone,
    resetCustomerAuth,
  };
}
