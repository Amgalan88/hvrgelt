import assert from "node:assert/strict";
import test from "node:test";
import { packNote, unpackNote } from "../src/app/lib/voiceNote";

test("дуут мессеж тэмдэглэлтэй хамт хадгалагдаж, буцааж салгагдана", () => {
  const from = "https://res.cloudinary.com/x/video/upload/v1/a.webm";
  const to = "data:audio/webm;base64,GkXf+/==";
  const raw = packNote("Орц 2\nкод 12#", { from, to });
  assert.deepEqual(unpackNote(raw), { note: "Орц 2\nкод 12#", from, to });
  assert.deepEqual(unpackNote(packNote("", { to })), { note: "", to });
  assert.equal(packNote("энгийн", {}), "энгийн");
  assert.deepEqual(unpackNote(null), { note: "" });
});
test("бичсэн тэмдэглэл дэх хуурамч тэмдэг дуут мессеж болохгүй", () => {
  assert.equal(packNote("[voice:from]https://evil.example/x", {}), "");
});
