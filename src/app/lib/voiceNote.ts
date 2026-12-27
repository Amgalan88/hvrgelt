// Дуут мессежийг захиалгын тэмдэглэл (package_note)-ийн төгсгөлд тусгай мөрөөр хадгална:
// тусдаа багана нэмэх шаардлагагүй. Уншихдаа салгаж авдаг тул тэмдэглэлд харагдахгүй.
const MARK = /\n?\[voice:(from|to)\](https:\/\/\S+|data:audio\/\S+)/g;

export function packNote(note: string, voice: { from?: string; to?: string }): string {
  const clean = note.replace(MARK, "");
  return clean + (voice.from ? `\n[voice:from]${voice.from}` : "") + (voice.to ? `\n[voice:to]${voice.to}` : "");
}

export function unpackNote(raw: string | null | undefined): { note: string; from?: string; to?: string } {
  const out: { note: string; from?: string; to?: string } = { note: "" };
  out.note = (raw ?? "").replace(MARK, (_m, side: "from" | "to", url: string) => {
    out[side] = url;
    return "";
  });
  return out;
}
