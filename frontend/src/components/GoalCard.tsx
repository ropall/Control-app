import type { Goal } from "../api/types";
import { ContributionForm } from "./ContributionForm";
import { ProgressBar } from "./ProgressBar";

interface GoalCardProps {
  goal: Goal;
}

function money(currency: string, amount: string): string {
  return `${currency} ${amount}`;
}

export function GoalCard({ goal }: GoalCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="mb-2 flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-800">{goal.name}</h3>
        {goal.isOverdue && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
            Vencida
          </span>
        )}
        {goal.isAchieved && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
            Lograda
          </span>
        )}
      </header>

      <ProgressBar percent={goal.progressPercent} achieved={goal.isAchieved} />

      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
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
        <div>
          <dt className="text-slate-500">Restante</dt>
          <dd className="font-medium text-slate-800">
            {money(goal.currency, goal.remainingAmount)}
          </dd>
        </div>
      </dl>

      <p className="mt-2 text-xs text-slate-400">
        Fecha límite: {goal.deadline}
      </p>

      <ContributionForm goal={goal} />
    </article>
  );
}
