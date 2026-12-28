import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useUser, type QuickOrder } from "../shared/UserContext";
import { useUndo } from "../shared/Undo";
import { Field, fieldCls } from "../shared/Field";
import { SectionTitle } from "../shared/Menu";
import { chipBtn, mainBtn, subBtn } from "../shared/OrderCard";
import { Sheet } from "../shared/Sheet";

const EMOJIS = ["📦", "🧳", "🛒", "☕", "🏪", "📄", "🎁", "🍱", "💊", "👕"];
const full = (addr: string, detail?: string) => [addr, detail].filter(Boolean).join(", ");

/** Байнгын хүргэлтүүд: дарахад хоёр хаяг нь бөглөгдөж, шалгах алхам руу орно */
export function QuickOrders({ onUse }: { onUse: (qo: QuickOrder) => void }) {
  const { quickOrders } = useUser();
  const [managing, setManaging] = useState(false);
  const [form, setForm] = useState<QuickOrder | "new" | null>(null);
  return (
    <div className="space-y-1.5">
      <SectionTitle action={quickOrders.length > 0 && <button type="button" onClick={() => setManaging((v) => !v)} className={chipBtn}>{managing ? "Болсон" : "Засах"}</button>}>Давтан захиалах</SectionTitle>
      <div className="flex gap-1.5 overflow-x-auto -mx-6 px-6 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {quickOrders.map((qo) => (
          <button
            key={qo.id}
            type="button"
            onClick={() => (managing ? setForm(qo) : onUse(qo))}
            className="shrink-0 min-h-12 flex items-center gap-2 bg-card border border-border rounded-[14px] pl-2 pr-3 text-[13px] leading-[17px] font-semibold hover:border-primary/40 transition-colors"
          >
            <span aria-hidden className="w-8 h-8 rounded-[10px] bg-secondary flex items-center justify-center text-[17px]">{qo.emoji}</span>
            <span className="max-w-[9rem] truncate">{qo.label}</span>
            {managing && <Pencil className="w-3.5 h-3.5 text-primary" aria-label="Засах" />}
          </button>
        ))}
        <button type="button" onClick={() => setForm("new")} className="shrink-0 min-h-12 flex items-center gap-1.5 border border-dashed border-[var(--field-border)] rounded-[14px] px-3 text-[13px] leading-[17px] font-semibold text-primary">
          <Plus className="w-4 h-4" /> {quickOrders.length ? "Нэмэх" : "Байнгын хүргэлт нэмэх"}
        </button>
      </div>
      <QuickOrderForm value={form} onClose={() => setForm(null)} />
    </div>
  );
}

function QuickOrderForm({ value, onClose }: { value: QuickOrder | "new" | null; onClose: () => void }) {
  const { quickOrders, saveQuickOrders, savedAddresses } = useUser();
  const { offerUndo } = useUndo();
  const editing = value && value !== "new" ? value : null;
  const [label, setLabel] = useState("");
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  useEffect(() => {
    if (!value) return;
    setLabel(editing?.label ?? "");
    setEmoji(editing?.emoji ?? EMOJIS[0]);
    setFrom(editing ? full(editing.fromAddress, editing.fromDetail) : "");
    setTo(editing ? full(editing.toAddress, editing.toDetail) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const ready = !!label.trim() && !!from.trim() && !!to.trim();

  function save() {
    if (!ready) return;
    const same = (a: string, b?: string) => !!b && a.trim() === b;
    const pos = (text: string) => savedAddresses.find((a) => text.trim().includes(full(a.address, a.detail)))?.pos;
    const item: QuickOrder = {
      ...(editing ?? {}),
      id: editing?.id ?? "qo-" + Date.now(),
      label: label.trim(), emoji,
      fromAddress: from.trim(), fromDetail: "",
      toAddress: to.trim(), toDetail: "",
      // Хаяг өөрчлөгдсөн бол хуучин цэг нь хамаарахгүй
      fromPos: editing && same(from, full(editing.fromAddress, editing.fromDetail)) ? editing.fromPos : pos(from),
      toPos: editing && same(to, full(editing.toAddress, editing.toDetail)) ? editing.toPos : pos(to),
    };
    saveQuickOrders(editing ? quickOrders.map((q) => (q.id === item.id ? item : q)) : [...quickOrders, item]);
    onClose();
  }

  function remove() {
    if (!editing) return;
    const prev = quickOrders;
    saveQuickOrders(prev.filter((q) => q.id !== editing.id));
    onClose();
    offerUndo(`«${editing.label}» устгагдлаа`, () => saveQuickOrders(prev));
  }

  const saved = (set: (v: string) => void) => savedAddresses.length > 0 && (
    <div className="flex flex-wrap gap-1.5 pt-0.5">
      {savedAddresses.map((a) => <button key={a.id} type="button" onClick={() => set(full(a.address, a.detail))} className={chipBtn}>{a.label}</button>)}
    </div>
  );

  return (
    <Sheet
      open={!!value}
      onClose={onClose}
      title={editing ? "Байнгын хүргэлт засах" : "Байнгын хүргэлт нэмэх"}
      subtitle="Дараа нь нэг дараад хоёр хаяг бэлэн бөглөгдөнө"
      footer={
        <div className="flex gap-2">
          {editing && <button type="button" onClick={remove} aria-label="Устгах" className={`${subBtn} text-destructive`}><Trash2 className="w-5 h-5" /></button>}
          <button type="button" onClick={save} disabled={!ready} className={`${mainBtn} ${ready ? "hv-next" : ""}`}>Хадгалах</button>
        </div>
      }
    >
      <Field label="Нэр">{(id) => <input id={id} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Жишээ: Карго авах" maxLength={30} className={fieldCls} />}</Field>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Тэмдэг">
        {EMOJIS.map((e) => (
          <button key={e} type="button" role="radio" aria-checked={emoji === e} aria-label={e} onClick={() => setEmoji(e)} className={`h-11 rounded-[12px] text-[19px] transition-colors ${emoji === e ? "bg-primary" : "bg-card border border-border"}`}>{e}</button>
        ))}
      </div>
      <Field label="Авах хаяг">{(id) => <><input id={id} value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Баг, байр, орц, тоот" className={fieldCls} />{saved(setFrom)}</>}</Field>
      <Field label="Хүргэх хаяг">{(id) => <><input id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder="Хаана, хэнд хүргэх хаяг" className={fieldCls} />{saved(setTo)}</>}</Field>
    </Sheet>
  );
}
