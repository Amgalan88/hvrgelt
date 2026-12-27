import assert from "node:assert/strict";
import { test } from "node:test";
import { byAssignPriority, courierPresence } from "../src/app/lib/courierPresence.js";

const now = Date.parse("2026-12-27T10:00:00Z");
const loc = (minAgo: number) => ({ courierId: "c", lat: 49.4, lng: 105.9, updatedAt: new Date(now - minAgo * 60_000).toISOString() });
const on = { id: "c", available: true, verified: true };
const off = { ...on, available: false };

test("төлөв: ажилд гарсан, хүргэлттэй, амарч байна", () => {
  assert.equal(courierPresence(on, [], loc(1), now).status, "working");
  assert.equal(courierPresence(off, [], loc(1), now).status, "resting");
  assert.equal(courierPresence(off, [{ courierId: "c", status: "авсан" }], loc(1), now).status, "busy");
  assert.equal(courierPresence(off, [{ courierId: "c", status: "хүргэгдсэн" }, { courierId: "x", status: "авсан" }], loc(1), now).status, "resting");
  assert.equal(courierPresence({ ...on, verified: false }, [], loc(1), now).status, "unverified");
});

test("ажилд гарсан хүргэгчийн сүүлийн байршил хуучирсан ч харагдана", () => {
  assert.deepEqual([1, 9, 11, 5000].map((m) => courierPresence(on, [], loc(m), now).fresh), [true, true, false, false]);
  assert.equal(courierPresence(on, [], loc(5000), now).onMap, true);
  assert.equal(courierPresence(off, [], loc(60), now).onMap, true);
  assert.equal(courierPresence(off, [], loc(5000), now).onMap, false);
  assert.equal(courierPresence(on, [], undefined, now).onMap, false);
});

test("томилох дараалал: ажилд гарсан, ойр нь эхэнд", () => {
  const list = [
    { n: "rest", status: "resting" as const, km: 0.1 },
    { n: "nopos", status: "working" as const, km: null },
    { n: "far", status: "working" as const, km: 5 },
    { n: "busy", status: "busy" as const, km: 0.2 },
    { n: "near", status: "working" as const, km: 1 },
  ];
  assert.deepEqual(list.sort(byAssignPriority).map((x) => x.n), ["near", "far", "nopos", "busy", "rest"]);
});
