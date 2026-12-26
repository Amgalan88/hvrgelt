// api/auth.ts-ийн дүрмүүд: нууц үг, хуучин PIN-ээс шилжих, SMS-ээр сэргээх.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { fakePostgrest, type Tables } from "./fake-postgrest.js";
import { passwordProblem } from "./password.js";

const tables: Tables = {};
let api: { fetch(r: Request): Promise<Response> };
let hash: (s: string) => string;
let close = () => {};

before(async () => {
  const db = await fakePostgrest(tables);
  close = db.close;
  process.env.SUPABASE_URL = db.url;
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test";
  delete process.env.AUTH_SECRET;
  const path = "../api/auth.js"; // api/ нь tsconfig-д ордоггүй тул төрлийг нь шалгуулахгүй
  const mod = await import(path);
  api = mod.default;
  hash = mod.hashSecret;
});
after(() => close());

const GOOD = "nogoon-taxi-42";
const verification = (id: string, phone: string, purpose: string, role: string | null = null) => ({
  id, phone, purpose, role, verified_at: new Date().toISOString(), used_at: null,
});

beforeEach(() => {
  for (const k of Object.keys(tables)) delete tables[k];
  Object.assign(tables, {
    customers: [
      { id: "pin", name: "Б. Болд", phone: "99000001", auth_method: "pin", auth_key: hash("1234"), phone_verified_at: "x" },
      { id: "rst", name: "Д. Сувд", phone: "99000002", auth_method: "reset", auth_key: "", phone_verified_at: "x" },
      { id: "pass", name: "Г. Наран", phone: "99000003", auth_method: "pass", auth_key: hash(GOOD), phone_verified_at: "x" },
    ],
    operators: [{ id: "op", name: "Н. Оюун", phone: "99000004", active: true, auth_method: "password", auth_key: hash("onetime-1") }],
    couriers: [],
    partners: [{ id: "pr", name: "Дэлгүүр", phone: "99000005", active: true, auth_method: "password", auth_key: hash("partner-1") }],
    phone_verifications: [],
    auth_attempts: [],
  });
});

async function call(action: string, body: object, token = "") {
  const headers = token ? { authorization: `Bearer ${token}` } : undefined;
  const r = await api.fetch(new Request("http://x/api/auth", { method: "POST", headers, body: JSON.stringify({ action, ...body }) }));
  return { status: r.status, body: await r.json() };
}
const customer = (id: string) => tables.customers.find((c) => c.id === id)!;

test("нууц үгийн дүрэм", () => {
  assert.equal(passwordProblem(GOOD, "99000001"), null);
  for (const bad of ["1234567", "11111111", "12345678", "98765432", "password", "99000001", "97699000001"]) {
    assert.ok(passwordProblem(bad, "99000001"), bad);
  }
});

test("lookup нэр, үүрэг, id буцаахгүй", async () => {
  assert.deepEqual((await call("lookup", { phone: "99000003" })).body, { found: true, authMethod: "password" });
  assert.deepEqual((await call("lookup", { phone: "99000004" })).body, { found: true, authMethod: "password" });
  assert.deepEqual((await call("lookup", { phone: "99000009" })).body, { found: false });
});

test("хуучин PIN → нууц үг, дараа нь PIN ажиллахгүй", async () => {
  const login = await call("login", { phone: "99000001", key: "1234" });
  assert.equal(login.body.needsSetup, true);
  assert.equal(login.body.session, undefined);
  assert.equal((await call("setup", { phone: "99000001", oldKey: "9999", key: GOOD })).status, 401);
  assert.equal((await call("setup", { phone: "99000001", oldKey: "1234", key: "4321" })).status, 400);
  assert.equal((await call("setup", { phone: "99000001", oldKey: "1234", key: GOOD })).body.ok, true);
  assert.equal(customer("pin").auth_method, "pass");
  assert.equal((await call("login", { phone: "99000001", key: "1234" })).status, 401);
  const again = await call("login", { phone: "99000001", key: GOOD });
  assert.equal(again.body.ok, true);
  assert.equal(again.body.needsSetup, undefined);
});

test("цэвэрлэсэн бүртгэлийг SMS-гүй эзэмшиж болохгүй", async () => {
  for (const oldKey of [undefined, "", "1234"]) {
    assert.equal((await call("setup", { phone: "99000002", oldKey, key: GOOD })).status, 403);
  }
  assert.equal((await call("login", { phone: "99000002", key: "" })).status, 401);
  assert.equal((await call("reset-password", { phone: "99000002", verificationId: "", key: GOOD })).status, 400);
  tables.phone_verifications.push(verification("other", "99000003", "reset"), verification("signup", "99000002", "signup", "customer"));
  assert.equal((await call("reset-password", { phone: "99000002", verificationId: "other", key: GOOD })).status, 400);
  assert.equal((await call("reset-password", { phone: "99000002", verificationId: "signup", key: GOOD })).status, 400);
  assert.equal(customer("rst").auth_method, "reset");

  tables.phone_verifications.push(verification("mine", "99000002", "reset"));
  assert.equal((await call("reset-password", { phone: "99000002", verificationId: "mine", key: "123" })).status, 400);
  const ok = await call("reset-password", { phone: "99000002", verificationId: "mine", key: GOOD });
  assert.equal(ok.body.id, "rst");
  assert.equal((await call("reset-password", { phone: "99000002", verificationId: "mine", key: `${GOOD}2` })).status, 400);
  assert.equal((await call("login", { phone: "99000002", key: GOOD })).body.ok, true);
});

test("5 буруу оролдлого түгжинэ, SMS-ээр сэргээвэл тайлагдана", async () => {
  for (let i = 0; i < 5; i++) assert.equal((await call("login", { phone: "99000003", key: "wrong" })).status, 401);
  assert.equal((await call("login", { phone: "99000003", key: GOOD })).status, 429);
  tables.phone_verifications.push(verification("v", "99000003", "reset"));
  assert.equal((await call("reset-password", { phone: "99000003", verificationId: "v", key: `${GOOD}x` })).body.ok, true);
  assert.equal((await call("login", { phone: "99000003", key: `${GOOD}x` })).body.ok, true);
});

test("операторын нэг удаагийн нууц үг солиулна, партнёрынх байнгын", async () => {
  assert.equal((await call("login", { phone: "99000004", key: "onetime-1" })).body.needsSetup, true);
  assert.equal((await call("setup", { phone: "99000004", oldKey: "onetime-1", key: GOOD })).body.role, "operator");
  assert.equal((await call("login", { phone: "99000005", key: "partner-1" })).body.needsSetup, undefined);
  assert.equal((await call("setup", { phone: "99000003", oldKey: GOOD, key: `${GOOD}2` })).status, 409);
});

test("бүртгэл: SMS болон зөв нууц үг шаардана", async () => {
  const base = { role: "customer", name: "Т. Бат", phone: "99000008" };
  assert.equal((await call("register", { ...base, key: GOOD })).status, 400);
  tables.phone_verifications.push(verification("new", "99000008", "signup", "customer"));
  assert.equal((await call("register", { ...base, key: "1234", verificationId: "new" })).status, 400);
  assert.equal(tables.phone_verifications[0].used_at, null, "буруу нууц үг SMS-ийг зарцуулахгүй");
  assert.equal((await call("register", { ...base, key: GOOD, verificationId: "new" })).body.ok, true);
  assert.equal(tables.customers.at(-1)!.auth_method, "pass");
  assert.ok(!JSON.stringify(tables.customers).includes(GOOD));
});

test("нэвтрээгүй хүн нууц үг солих, админы үйлдэл хийж чадахгүй", async () => {
  assert.equal((await call("change", { oldKey: GOOD, key: `${GOOD}2` })).status, 401);
  assert.equal((await call("admin-reset", { id: "pass" })).status, 403);
  assert.equal((await call("admin-set", { table: "operators", id: "op", password: "longenough" })).status, 403);
  assert.equal(customer("pass").auth_method, "pass");
});

test("нууц үг солиход одоогийнх нь зөв байх ёстой", async () => {
  assert.equal((await call("change", { oldKey: "wrong", key: `${GOOD}2` }, "customer.pass")).status, 400);
  assert.equal((await call("change", { oldKey: GOOD, key: "short" }, "customer.pass")).status, 400);
  assert.equal((await call("change", { oldKey: GOOD, key: `${GOOD}2` }, "customer.pass")).body.ok, true);
  assert.equal((await call("login", { phone: "99000003", key: `${GOOD}2` })).body.ok, true);
  assert.equal((await call("change", { oldKey: "1234", key: GOOD }, "customer.pin")).body.ok, true);
  assert.equal(customer("pin").auth_method, "pass");
});

test("админ: захиалагчийг цэвэрлэх, ажилтанд нэг удаагийн нууц үг өгөх", async () => {
  assert.equal((await call("admin-reset", { id: "pass" }, "customer.pin")).status, 403);
  assert.equal((await call("admin-reset", { id: "pass" }, "superadmin.sa1")).body.ok, true);
  assert.equal(customer("pass").auth_method, "reset");
  assert.equal((await call("login", { phone: "99000003", key: GOOD })).status, 401);
  assert.equal((await call("admin-set", { table: "operators", id: "op", password: "1234" }, "superadmin.sa1")).status, 400);
  assert.equal((await call("admin-set", { table: "operators", id: "op", password: "onetime-2" }, "superadmin.sa1")).body.ok, true);
  assert.equal((await call("login", { phone: "99000004", key: "onetime-2" })).body.needsSetup, true);
});
