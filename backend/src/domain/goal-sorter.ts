/**
 * `GoalSorter` — módulo profundo y puro.
 *
 * Ordena la lista de metas activas por urgencia, siguiendo el PRD:
 *   1. Las vencidas (`isOverdue`) al tope.
 *   2. Luego por `deadline` ascendente (la más próxima primero).
 *   3. Empate de fecha → desempate determinista por `createdAt` ascendente.
 *
 * El orden es estable (un empate total conserva el orden de entrada) y la
 * función es pura: devuelve un arreglo nuevo sin mutar el original. Es la única
 * fuente de esta regla; el frontend solo renderiza en el orden recibido.
 */
export interface SortableGoal {
  /** Vencida y aún no lograda. Las vencidas se agrupan al tope. */
  isOverdue: boolean;
  /** Fecha límite como fecha local 'YYYY-MM-DD'. */
  deadline: string;
  /** Marca de creación ISO 8601; desempate determinista. */
  createdAt: string;
}

export function sortActiveGoals<T extends SortableGoal>(goals: readonly T[]): T[] {
  // Copia para no mutar la entrada. `Array.prototype.sort` es estable en Node 22,
  // así que un empate total preserva el orden original.
  return [...goals].sort(compareGoals);
}

function compareGoals(a: SortableGoal, b: SortableGoal): number {
  // Vencidas primero: `true` (1) debe ir antes que `false` (0), de ahí b - a.
  if (a.isOverdue !== b.isOverdue) {
    return Number(b.isOverdue) - Number(a.isOverdue);
  }

  // `deadline` es 'YYYY-MM-DD'; el orden lexicográfico coincide con el cronológico.
  if (a.deadline !== b.deadline) {
    return a.deadline < b.deadline ? -1 : 1;
  }

  // Desempate determinista: ISO 8601 también ordena bien lexicográficamente.
  if (a.createdAt !== b.createdAt) {
    return a.createdAt < b.createdAt ? -1 : 1;
  }

  return 0;
}
