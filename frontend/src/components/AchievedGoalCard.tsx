import type { Goal } from "../api/types";
import { ProgressBar } from "./ProgressBar";

interface AchievedGoalCardProps {
  goal: Goal;
}

function money(currency: string, amount: string): string {
  return `${currency} ${amount}`;
}

/**
 * Tarjeta de solo lectura para la bóveda de "Logrados". Sin editar/eliminar ni
 * formulario de aporte: reactivar una lograda (restándole saldo) es el corte
 * 008, todavía no construido.
 */
export function AchievedGoalCard({ goal }: AchievedGoalCardProps) {
  return (
    <article className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-sm">
      <header className="mb-2 flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-800">{goal.name}</h3>
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
          Lograda
        </span>
      </header>

      <ProgressBar percent={goal.progressPercent} achieved={goal.isAchieved} />

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-slate-500">Ahorrado</dt>
          <dd className="font-medium text-slate-800">
            {money(goal.currency, goal.currentAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Objetivo</dt>
          <dd className="font-medium text-slate-800">
            {money(goal.currency, goal.targetAmount)}
          </dd>
        </div>
      </dl>

      {goal.completedAt && (
        <p className="mt-2 text-xs text-slate-400">
          Lograda el {new Date(goal.completedAt).toLocaleDateString()}
        </p>
      )}
    </article>
  );
}
