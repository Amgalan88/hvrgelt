export interface Stat {
  label: string;
  value: string | number;
  /** Анхаарал шаардсан тоо — зөвхөн энэ нь брэнд өнгөөр тодорно */
  highlight?: boolean;
}

/** Тоон үзүүлэлтийн нэг мөр — хайрцаггүй, нимгэн зураасаар тусгаарлана */
export function StatStrip({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid divide-x divide-border py-1" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col-reverse justify-end px-1.5 text-center">
          <dt className="text-xs text-muted-foreground leading-tight mt-0.5">{s.label}</dt>
          <dd className={`text-xl font-bold leading-tight ${s.highlight ? "text-primary" : ""}`}>{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
