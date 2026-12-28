/** "Өнөөдөр", "Өчигдөр", "10-р сарын 12" */
export function dayLabel(iso?: string): string {
  if (!iso) return "Өмнө";
  const d = new Date(iso);
  const today = new Date();
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(today) - start(d)) / 86400000);
  if (diff === 0) return "Өнөөдөр";
  if (diff === 1) return "Өчигдөр";
  const md = `${d.getMonth() + 1}-р сарын ${d.getDate()}`;
  return d.getFullYear() === today.getFullYear() ? md : `${d.getFullYear()} оны ${md}`;
}

/** Өдрөөр бүлэглэнэ (шинэ нь эхэнд) */
export function groupByDay<T extends { insertedAt?: string }>(list: T[]): { day: string; items: T[] }[] {
  const groups: { day: string; items: T[] }[] = [];
  for (const o of list) {
    const day = dayLabel(o.insertedAt);
    const g = groups.find((x) => x.day === day);
    if (g) g.items.push(o);
    else groups.push({ day, items: [o] });
  }
  return groups;
}
