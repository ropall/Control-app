import { useState, type FormEvent, type ReactNode } from "react";

import { ApiValidationError } from "../api/types";
import { useCreateGoal } from "../hooks/useGoals";

const EMPTY = { name: "", targetAmount: "", currency: "USD", deadline: "" };

export function CreateGoalForm() {
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const createGoal = useCreateGoal();

  function update(field: keyof typeof EMPTY, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFieldErrors({});
    setGeneralError(null);

    createGoal.mutate(form, {
      onSuccess: () => setForm(EMPTY),
      onError: (error) => {
        if (error instanceof ApiValidationError) {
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

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <h2 className="text-lg font-semibold text-slate-800">Nueva meta</h2>

      <Field label="Nombre" error={fieldErrors.name}>
        <input
          type="text"
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          maxLength={80}
          className="input"
          placeholder="Viaje a Japón"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Monto objetivo" error={fieldErrors.targetAmount}>
          <input
            type="text"
            inputMode="decimal"
            value={form.targetAmount}
            onChange={(e) => update("targetAmount", e.target.value)}
            className="input"
            placeholder="5000.00"
          />
        </Field>

        <Field label="Moneda" error={fieldErrors.currency}>
          <input
            type="text"
            value={form.currency}
            onChange={(e) => update("currency", e.target.value.toUpperCase())}
            maxLength={3}
            className="input"
            placeholder="USD"
          />
        </Field>
      </div>

      <Field label="Fecha límite" error={fieldErrors.deadline}>
        <input
          type="date"
          value={form.deadline}
          onChange={(e) => update("deadline", e.target.value)}
          className="input"
        />
      </Field>

      {generalError && <p className="text-sm text-red-600">{generalError}</p>}

      <button
        type="submit"
        disabled={createGoal.isPending}
        className="w-full rounded-lg bg-sky-600 px-4 py-2.5 font-medium text-white transition hover:bg-sky-700 disabled:opacity-50 sm:w-auto"
      >
        {createGoal.isPending ? "Creando…" : "Crear meta"}
      </button>
    </form>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  children: ReactNode;
}

function Field({ label, error, children }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
