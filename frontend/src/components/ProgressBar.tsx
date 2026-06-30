interface ProgressBarProps {
  /** Porcentaje 0–100. */
  percent: number;
  achieved: boolean;
}

/** Barra de progreso de una meta. El valor ya viene topado 0–100 del backend. */
export function ProgressBar({ percent, achieved }: ProgressBarProps) {
  const width = Math.max(0, Math.min(100, percent));
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
      <div
        className={`h-full rounded-full transition-all ${
          achieved ? "bg-emerald-500" : "bg-sky-500"
        }`}
        style={{ width: `${width}%` }}
        role="progressbar"
        aria-valuenow={width}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </div>
  );
}
