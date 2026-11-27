/* The claim's tolerance band drawn to scale: claimed value, exact band, tolerance band, and the rerun result(s). */
export function Ruler({ claimed, band, tolerance, results }: { claimed: number; band: number; tolerance: number; results: { label: string; value: number }[] }) {
  const values = [claimed - tolerance * 1.6, claimed + tolerance * 1.6, ...results.map((r) => r.value)];
  const lo = Math.min(...values) - tolerance * 0.2;
  const hi = Math.max(...values) + tolerance * 0.2;
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="pt-2" data-testid="ruler">
      <div className="ruler">
        <div className="axis" />
        <div className="tol" style={{ left: pos(claimed - tolerance), width: `calc(${pos(claimed + tolerance)} - ${pos(claimed - tolerance)})` }} />
        <div className="exact" style={{ left: pos(claimed - band), width: `max(2px, calc(${pos(claimed + band)} - ${pos(claimed - band)}))` }} />
        <div className="mk claim" style={{ left: pos(claimed) }}>
          claimed {claimed.toFixed(1)}
        </div>
      </div>
      <div className="relative h-[66px]">
        {results.map((r, i) => (
          <div key={r.label} className="absolute -translate-x-1/2 text-center font-[family-name:var(--font-mono)] text-[11px]" style={{ left: pos(r.value), top: 0 }}>
            <span className="mx-auto block w-[2px]" style={{ height: 14 + i * 22, background: i === 0 ? "var(--lime)" : "#fff" }} />
            <span className={i === 0 ? "lime" : ""}>
              {r.label} {r.value.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between font-[family-name:var(--font-mono)] text-[11px] text-[var(--muted)]">
        <span>{lo.toFixed(1)}</span>
        <span>tolerance ±{tolerance.toFixed(1)} · exact ±{band.toFixed(2)}</span>
        <span>{hi.toFixed(1)}</span>
      </div>
    </div>
  );
}
