import { useState, type FormEvent } from "react";

import { ApiValidationError, type Goal } from "../api/types";
import { useAddContribution } from "../hooks/useGoals";

interface ContributionFormProps {
  goal: Goal;
}

/** Registro rápido de un aporte. Optimista: la barra reacciona al instante. */
export function ContributionForm({ goal }: ContributionFormProps) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const addContribution = useAddContribution(goal.id);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (amount.trim() === "") {
      return;
    }

    addContribution.mutate(
      { amount },
      {
        onSuccess: () => setAmount(""),
        onError: (err) => {
          if (err instanceof ApiValidationError) {
            setError(err.errors[0]?.message ?? "Aporte inválido.");
          } else {
            setError(err.message);
          }
        },
      },
    );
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
          className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-sky-700 disabled:opacity-50"
        >
          Aportar
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </form>
  );
}
