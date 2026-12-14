interface ActivityChartProps {
  values: number[];
  labels: string[];
}

export function ActivityChart({ values, labels }: ActivityChartProps) {
  const max = Math.max(...values, 1);
  const labelCount = Math.min(labels.length, 6);
  const labelIndexes = Array.from({ length: labelCount }, (_, index) => {
    if (labelCount <= 1) return 0;
    return Math.round((index * (labels.length - 1)) / (labelCount - 1));
  });
  const points = values.map((value, index) => `${(index / Math.max(values.length - 1, 1)) * 100},${92 - (value / max) * 70}`).join(" ");
  const areaPoints = `0,100 ${points} 100,100`;

  return (
    <section className="rounded border border-pulse-outline bg-white p-4 shadow-surgical" aria-labelledby="activity-heading">
      <div className="flex items-start justify-between gap-3"><div><h2 id="activity-heading" className="font-display text-sm font-bold text-pulse-ink">Активность публикаций</h2><p className="mt-1 text-xs text-pulse-muted">Поступление материалов за выбранный период</p></div></div>
      <div className="mt-4 h-40">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" role="img" aria-label="График активности публикаций">
          <defs><linearGradient id="activity-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity=".22" /><stop offset="100%" stopColor="#2563eb" stopOpacity="0" /></linearGradient></defs>
          {[25, 50, 75].map((line) => <line key={line} x1="0" x2="100" y1={line} y2={line} stroke="#e2e8f0" strokeWidth=".5" strokeDasharray="1 2" />)}
          <polygon points={areaPoints} fill="url(#activity-fill)" />
          <polyline points={points} fill="none" stroke="#2563eb" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="relative mt-1 h-4 overflow-hidden font-mono text-[9px] text-pulse-muted" aria-label="Даты на графике">
        {labelIndexes.map((index, position) => (
          <span
            key={`${labels[index]}-${index}`}
            className="absolute max-w-[30%] truncate whitespace-nowrap"
            style={{
              left: `${(index / Math.max(labels.length - 1, 1)) * 100}%`,
              transform: position === 0 ? "translateX(0)" : position === labelIndexes.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
            }}
          >
            {labels[index]}
          </span>
        ))}
      </div>
    </section>
  );
}
