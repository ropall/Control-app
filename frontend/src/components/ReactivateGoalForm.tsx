import { useState, type FormEvent } from "react";

import {
  ApiValidationError,
  ConfirmationRequiredError,
  type Goal,
  type ReactivateGoalInput,
} from "../api/types";
import { useReactivateGoal } from "../hooks/useGoals";
import { ConfirmModal } from "./ConfirmModal";

interface ReactivateGoalFormProps {
  goal: Goal;
  onClose: () => void;
}

/**
 * Reactiva una meta lograda o abandonada: pide nueva fecha límite y si se
 * conserva el saldo o se empieza desde cero. Reactivar una lograda restándole
 * el saldo es destructivo (pierde el progreso), así que el backend responde
 * 409 y mostramos el `ConfirmModal` antes de reintentar con `confirm: true`,
 * igual que `EditGoalForm`. La regla vive en el backend.
 */
export function ReactivateGoalForm({ goal, onClose }: ReactivateGoalFormProps) {
  const [newDeadline, setNewDeadline] = useState("");
  const [keepBalance, setKeepBalance] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  // Reactivación pendiente de confirmación (lograda, restándole saldo).
  const [pending, setPending] = useState<ReactivateGoalInput | null>(null);
  const reactivateGoal = useReactivateGoal(goal.id);

  function submit(input: ReactivateGoalInput) {
    setFieldErrors({});
    setGeneralError(null);
    reactivateGoal.mutate(input, {
      onSuccess: () => {
        setPending(null);
        onClose();
      },
      onError: (error) => {
        if (error instanceof ConfirmationRequiredError) {
          setPending(input);
        } else if (error instanceof ApiValidationError) {
          setFieldErrors(
            Object.fromEntries(
              error.errors.map((e) => [e.field, e.message] as const),
            ),
          );
        } else {
          setGeneralError(error.message);
        }
      },
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit({ newDeadline, keepBalance });
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
      >
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">
            Nueva fecha límite
          </span>
          <input
            type="date"
            value={newDeadline}
            onChange={(e) => setNewDeadline(e.target.value)}
            className="input"
            required
          />
          {fieldErrors.newDeadline && (
            <span className="mt-1 block text-xs text-red-600">
              {fieldErrors.newDeadline}
            </span>
          )}
        </label>

        <fieldset className="text-sm">
          <legend className="mb-1 font-medium text-slate-700">
            Saldo actual ({goal.currency} {goal.currentAmount})
          </legend>
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-4">
            <label className="inline-flex items-center gap-2 py-1.5">
              <input
                type="radio"
                name={`keep-balance-${goal.id}`}
                checked={keepBalance}
                onChange={() => setKeepBalance(true)}
                className="h-4 w-4"
              />
              Conservar saldo
            </label>
            <label className="inline-flex items-center gap-2 py-1.5">
              <input
                type="radio"
                name={`keep-balance-${goal.id}`}
                checked={!keepBalance}
                onChange={() => setKeepBalance(false)}
                className="h-4 w-4"
              />
              Empezar desde cero
            </label>
          </div>
          {fieldErrors.keepBalance && (
            <span className="mt-1 block text-xs text-red-600">
              {fieldErrors.keepBalance}
            </span>
          )}
        </fieldset>

        {generalError && <p className="text-xs text-red-600">{generalError}</p>}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={reactivateGoal.isPending}
            className="rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-sky-700 disabled:opacity-50"
          >
            Reactivar
          </button>
        </div>
      </form>

      {pending && (
        <ConfirmModal
          title="Reactivar restando el saldo"
          message={
            <>
              Esta meta ya está lograda. Empezar desde cero llevará el saldo de{" "}
              {goal.currency} {goal.currentAmount} a 0 y la moverá de vuelta a
              tus metas activas. ¿Continuar?
            </>
          }
          confirmLabel="Sí, reactivar"
          destructive
          busy={reactivateGoal.isPending}
          onCancel={() => setPending(null)}
          onConfirm={() => submit({ ...pending, confirm: true })}
        />
      )}
    </>
  );
}
