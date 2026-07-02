import { type ReactNode } from "react";

interface ConfirmModalProps {
  /** Título corto de la acción a confirmar. */
  title: string;
  /** Mensaje explicativo (qué pasará al confirmar). */
  message: ReactNode;
  /** Texto del botón de confirmación. */
  confirmLabel?: string;
  /** Si el botón de confirmar denota una acción destructiva (rojo). */
  destructive?: boolean;
  /** Deshabilita los botones mientras la acción está en curso. */
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Modal de confirmación reutilizable para acciones sustanciales (eliminar,
 * reducir el objetivo por debajo de lo ahorrado, y más adelante abandonar o
 * retirar dinero). No contiene lógica de negocio: solo pregunta y delega.
 */
export function ConfirmModal({
  title,
  message,
  confirmLabel = "Confirmar",
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
    >
      <div
        className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        <div className="mt-2 text-sm text-slate-600">{message}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`rounded-lg px-3 py-2.5 text-sm font-medium text-white transition disabled:opacity-50 ${
              destructive
                ? "bg-red-600 hover:bg-red-700"
                : "bg-sky-600 hover:bg-sky-700"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
