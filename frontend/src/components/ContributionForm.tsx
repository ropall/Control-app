import { useState, type FormEvent } from "react";

import {
  ApiValidationError,
  ConfirmationRequiredError,
  type Goal,
} from "../api/types";
import { useAddContribution } from "../hooks/useGoals";
import { ConfirmModal } from "./ConfirmModal";

interface ContributionFormProps {
  goal: Goal;
}

/** Registro rápido de un aporte. Optimista: la barra reacciona al instante. */
export function ContributionForm({ goal }: ContributionFormProps) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Monto pendiente de confirmación: un aporte negativo (corrección/retiro) que
  // el backend rechazó con 409 hasta que el usuario confirme.
  const [pendingConfirm, setPendingConfirm] = useState<string | null>(null);
  const addContribution = useAddContribution(goal.id);

  function submit(value: string, confirm: boolean) {
    setError(null);
    addContribution.mutate(
      { amount: value, confirm },
      {
        onSuccess: () => {
          setAmount("");
          setPendingConfirm(null);
        },
        onError: (err) => {
          if (err instanceof ConfirmationRequiredError) {
            setPendingConfirm(value);
            return;
          }
          setPendingConfirm(null);
          if (err instanceof ApiValidationError) {
            setError(err.errors[0]?.message ?? "Aporte inválido.");
          } else {
            setError(err.message);
          }
        },
      },
    );
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (amount.trim() === "") {
      return;
    }
    submit(amount, false);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3">
      <div className="flex gap-2">
        <input
          type="text"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className="input flex-1"
          placeholder={`Aportar (${goal.currency})`}
          aria-label="Monto del aporte"
        />
        <button
          type="submit"
          disabled={addContribution.isPending}
          className="rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sky-700 disabled:opacity-50"
        >
          Aportar
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}

      {pendingConfirm !== null && (
        <ConfirmModal
          title="Registrar corrección"
          message={
            <>
              Vas a registrar un aporte de {goal.currency} {pendingConfirm} en
              «{goal.name}». Es una corrección o retiro que reducirá el saldo
              ahorrado. El historial conserva el asiento.
            </>
          }
          confirmLabel="Registrar"
          destructive
          busy={addContribution.isPending}
          onCancel={() => setPendingConfirm(null)}
          onConfirm={() => submit(pendingConfirm, true)}
        />
      )}
    </form>
  );
}
