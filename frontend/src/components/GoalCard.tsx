import { useState } from "react";

import type { Goal } from "../api/types";
import { useAbandonGoal, useDeleteGoal } from "../hooks/useGoals";
import { ConfirmModal } from "./ConfirmModal";
import { ContributionForm } from "./ContributionForm";
import { EditGoalForm } from "./EditGoalForm";
import { ProgressBar } from "./ProgressBar";

interface GoalCardProps {
  goal: Goal;
}

function money(currency: string, amount: string): string {
  return `${currency} ${amount}`;
}

export function GoalCard({ goal }: GoalCardProps) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingAbandon, setConfirmingAbandon] = useState(false);
  const deleteGoal = useDeleteGoal(goal.id);
  const abandonGoal = useAbandonGoal(goal.id);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="mb-2 flex flex-col gap-2">
        <h3 className="break-words font-semibold text-slate-800">
          {goal.name}
        </h3>
        <div className="flex flex-wrap items-center gap-1">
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
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="rounded px-2 py-1.5 text-xs font-medium text-sky-600 hover:bg-sky-50"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => setConfirmingAbandon(true)}
            className="rounded px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
          >
            Abandonar
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="rounded px-2 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            Eliminar
          </button>
        </div>
      </header>

      <ProgressBar percent={goal.progressPercent} achieved={goal.isAchieved} />

      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-slate-500">Ahorrado</dt>
          <dd className="break-words font-medium text-slate-800">
            {money(goal.currency, goal.currentAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Objetivo</dt>
          <dd className="break-words font-medium text-slate-800">
            {money(goal.currency, goal.targetAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Restante</dt>
          <dd className="break-words font-medium text-slate-800">
            {money(goal.currency, goal.remainingAmount)}
          </dd>
        </div>
      </dl>

      <p className="mt-2 text-xs text-slate-400">
        Fecha límite: {goal.deadline}
      </p>

      {editing ? (
        <EditGoalForm goal={goal} onClose={() => setEditing(false)} />
      ) : (
        <ContributionForm goal={goal} />
      )}

      {confirmingDelete && (
        <ConfirmModal
          title="Eliminar meta"
          message={
            <>
              ¿Seguro que quieres eliminar «{goal.name}»? Desaparecerá de tus
              vistas, aunque su historial de aportes se conserva.
            </>
          }
          confirmLabel="Eliminar"
          destructive
          busy={deleteGoal.isPending}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() =>
            deleteGoal.mutate(undefined, {
              onSuccess: () => setConfirmingDelete(false),
            })
          }
        />
      )}

      {confirmingAbandon && (
        <ConfirmModal
          title="Abandonar meta"
          message={
            <>
              ¿Seguro que quieres abandonar «{goal.name}»? Saldrá de tus metas
              activas y quedará en «Abandonadas», con su historial de aportes
              intacto. Podrás reactivarla más adelante.
            </>
          }
          confirmLabel="Abandonar"
          destructive
          busy={abandonGoal.isPending}
          onCancel={() => setConfirmingAbandon(false)}
          onConfirm={() =>
            abandonGoal.mutate(undefined, {
              onSuccess: () => setConfirmingAbandon(false),
            })
          }
        />
      )}
    </article>
  );
}
