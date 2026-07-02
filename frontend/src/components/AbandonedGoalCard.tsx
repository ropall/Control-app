import { useState } from "react";

import type { Goal } from "../api/types";
import { ProgressBar } from "./ProgressBar";
import { ReactivateGoalForm } from "./ReactivateGoalForm";

interface AbandonedGoalCardProps {
  goal: Goal;
}

function money(currency: string, amount: string): string {
  return `${currency} ${amount}`;
}

/**
 * Tarjeta de la sección "Abandonadas": de solo lectura salvo por "Reactivar",
 * que la devuelve a `status=active` con una nueva fecha límite (corte 008).
 */
export function AbandonedGoalCard({ goal }: AbandonedGoalCardProps) {
  const [reactivating, setReactivating] = useState(false);

  return (
    <article className="rounded-xl border border-slate-200 bg-slate-100/60 p-4 shadow-sm">
      <header className="mb-2 flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-800">{goal.name}</h3>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
            Abandonada
          </span>
          <button
            type="button"
            onClick={() => setReactivating((v) => !v)}
            className="text-xs font-medium text-sky-600 hover:underline"
          >
            Reactivar
          </button>
        </div>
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

      {reactivating && (
        <ReactivateGoalForm
          goal={goal}
          onClose={() => setReactivating(false)}
        />
      )}
    </article>
  );
}
