import { useState, type FormEvent, type ReactNode } from "react";

import {
  ApiValidationError,
  ConfirmationRequiredError,
  type Goal,
  type UpdateGoalInput,
} from "../api/types";
import { useUpdateGoal } from "../hooks/useGoals";
import { ConfirmModal } from "./ConfirmModal";

interface EditGoalFormProps {
  goal: Goal;
  onClose: () => void;
}

/**
 * Edición de los campos planos de una meta (nombre, objetivo, fecha). La moneda
 * no se edita (es inmutable). Si reducir el objetivo por debajo de lo ahorrado
 * exige confirmación, el backend responde 409 y mostramos el `ConfirmModal`
 * antes de reintentar con `confirm: true`. La regla vive en el backend.
 */
export function EditGoalForm({ goal, onClose }: EditGoalFormProps) {
  const [form, setForm] = useState({
    name: goal.name,
    targetAmount: goal.targetAmount,
    deadline: goal.deadline,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  // Edición pendiente de confirmación (reducir objetivo por debajo del ahorrado).
  const [pending, setPending] = useState<UpdateGoalInput | null>(null);
  const updateGoal = useUpdateGoal(goal.id);

  function update(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function submit(input: UpdateGoalInput) {
    setFieldErrors({});
    setGeneralError(null);
    updateGoal.mutate(input, {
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
    submit({
      name: form.name,
      targetAmount: form.targetAmount,
      deadline: form.deadline,
    });
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
      >
        <Field label="Nombre" error={fieldErrors.name}>
          <input
            type="text"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            maxLength={80}
            className="input"
          />
        </Field>

        <Field label="Monto objetivo" error={fieldErrors.targetAmount}>
          <input
            type="text"
            inputMode="decimal"
            value={form.targetAmount}
            onChange={(e) => update("targetAmount", e.target.value)}
            className="input"
          />
        </Field>

        <Field label="Fecha límite" error={fieldErrors.deadline}>
          <input
            type="date"
            value={form.deadline}
            onChange={(e) => update("deadline", e.target.value)}
            className="input"
          />
        </Field>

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
            disabled={updateGoal.isPending}
            className="rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-sky-700 disabled:opacity-50"
          >
            Guardar
          </button>
        </div>
      </form>

      {pending && (
        <ConfirmModal
          title="Reducir el objetivo"
          message={
            <>
              El nuevo objetivo ({goal.currency} {form.targetAmount}) es menor
              que lo que ya tienes ahorrado ({goal.currency}{" "}
              {goal.currentAmount}). ¿Quieres reducirlo de todas formas?
            </>
          }
          confirmLabel="Sí, reducir"
          destructive
          busy={updateGoal.isPending}
          onCancel={() => setPending(null)}
          onConfirm={() => submit({ ...pending, confirm: true })}
        />
      )}
    </>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
