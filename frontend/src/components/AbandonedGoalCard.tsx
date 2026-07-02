import type { Goal } from "../api/types";
import { ProgressBar } from "./ProgressBar";

interface AbandonedGoalCardProps {
  goal: Goal;
}

function money(currency: string, amount: string): string {
  return `${currency} ${amount}`;
}

/**
 * Tarjeta de solo lectura para la sección "Abandonadas". Sin editar/eliminar
 * ni formulario de aporte: reactivar una abandonada es el corte 008, todavía
 * no construido.
 */
export function AbandonedGoalCard({ goal }: AbandonedGoalCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-slate-100/60 p-4 shadow-sm">
      <header className="mb-2 flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-800">{goal.name}</h3>
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
          Abandonada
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

      {goal.abandonedAt && (
        <p className="mt-2 text-xs text-slate-400">
          Abandonada el {new Date(goal.abandonedAt).toLocaleDateString()}
        </p>
      )}
    </article>
  );
}
