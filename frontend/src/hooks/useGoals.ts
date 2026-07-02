import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  abandonGoal,
  createContribution,
  createGoal,
  deleteGoal,
  fetchAbandonedGoals,
  fetchAchievedGoals,
  fetchActiveGoals,
  reactivateGoal,
  updateGoal,
} from "../api/client";
import type {
  CreateContributionInput,
  CreateGoalInput,
  Goal,
  ReactivateGoalInput,
  UpdateGoalInput,
} from "../api/types";

export const ACTIVE_GOALS_KEY = ["goals", "active"] as const;

/** Lista de metas activas del usuario. */
export function useActiveGoals() {
  return useQuery({
    queryKey: ACTIVE_GOALS_KEY,
    queryFn: fetchActiveGoals,
  });
}

export const ACHIEVED_GOALS_KEY = ["goals", "achieved"] as const;

/**
 * Bóveda de "Logrados", paginada por cursor. `fetchNextPage` pide la
 * siguiente página; `hasNextPage` refleja si el backend devolvió `nextCursor`.
 */
export function useAchievedGoals() {
  return useInfiniteQuery({
    queryKey: ACHIEVED_GOALS_KEY,
    queryFn: ({ pageParam }) => fetchAchievedGoals(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}

export const ABANDONED_GOALS_KEY = ["goals", "abandoned"] as const;

/**
 * Sección "Abandonadas", paginada por cursor. Mismo esquema que
 * `useAchievedGoals`.
 */
export function useAbandonedGoals() {
  return useInfiniteQuery({
    queryKey: ABANDONED_GOALS_KEY,
    queryFn: ({ pageParam }) => fetchAbandonedGoals(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}

/** Crea una meta y refresca la lista de activas al tener éxito. */
export function useCreateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateGoalInput) => createGoal(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ACTIVE_GOALS_KEY });
    },
  });
}

/** Edita campos planos de una meta y refresca la lista al tener éxito. */
export function useUpdateGoal(goalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateGoalInput) => updateGoal(goalId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ACTIVE_GOALS_KEY });
    },
  });
}

/**
 * Elimina (soft-delete) una meta con optimistic UI: desaparece de la lista al
 * instante y, si el backend falla, se restaura.
 */
export function useDeleteGoal(goalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteGoal(goalId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ACTIVE_GOALS_KEY });
      const previous = queryClient.getQueryData<Goal[]>(ACTIVE_GOALS_KEY);
      queryClient.setQueryData<Goal[]>(ACTIVE_GOALS_KEY, (goals) =>
        goals?.filter((goal) => goal.id !== goalId),
      );
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ACTIVE_GOALS_KEY, context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ACTIVE_GOALS_KEY });
    },
  });
}

/**
 * Abandona una meta con optimistic UI: desaparece de activos al instante
 * (mismo patrón que `useDeleteGoal`) y refresca la lista de abandonadas. A
 * diferencia de eliminar, conserva la meta (y su ledger) accesible en su
 * propia sección.
 */
export function useAbandonGoal(goalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => abandonGoal(goalId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ACTIVE_GOALS_KEY });
      const previous = queryClient.getQueryData<Goal[]>(ACTIVE_GOALS_KEY);
      queryClient.setQueryData<Goal[]>(ACTIVE_GOALS_KEY, (goals) =>
        goals?.filter((goal) => goal.id !== goalId),
      );
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ACTIVE_GOALS_KEY, context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ACTIVE_GOALS_KEY });
      void queryClient.invalidateQueries({ queryKey: ABANDONED_GOALS_KEY });
    },
  });
}

/**
 * Reactiva una meta (lograda, vencida o abandonada): vuelve a activos con una
 * nueva fecha límite. Sin optimistic UI (a diferencia de eliminar/abandonar):
 * viene de un histórico paginado (Logrados/Abandonadas), así que simplemente
 * refrescamos las tres listas al terminar.
 */
export function useReactivateGoal(goalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReactivateGoalInput) => reactivateGoal(goalId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ACTIVE_GOALS_KEY });
      void queryClient.invalidateQueries({ queryKey: ACHIEVED_GOALS_KEY });
      void queryClient.invalidateQueries({ queryKey: ABANDONED_GOALS_KEY });
    },
  });
}

/**
 * Registra un aporte con optimistic UI: la barra se mueve al instante con una
 * estimación provisional y se reconcilia con la respuesta del backend (que es
 * la única fuente de los campos derivados).
 */
export function useAddContribution(goalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateContributionInput) =>
      createContribution(goalId, input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: ACTIVE_GOALS_KEY });
      const previous = queryClient.getQueryData<Goal[]>(ACTIVE_GOALS_KEY);
      queryClient.setQueryData<Goal[]>(ACTIVE_GOALS_KEY, (goals) =>
        goals?.map((goal) =>
          goal.id === goalId
            ? applyProvisionalContribution(goal, input.amount)
            : goal,
        ),
      );
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ACTIVE_GOALS_KEY, context.previous);
      }
    },
    onSettled: () => {
      // Un aporte puede cruzar el objetivo (pasa a Logrados) o retirar saldo de
      // una meta ya lograda (issue 008), así que ambas listas se refrescan.
      void queryClient.invalidateQueries({ queryKey: ACTIVE_GOALS_KEY });
      void queryClient.invalidateQueries({ queryKey: ACHIEVED_GOALS_KEY });
    },
  });
}

/**
 * Estimación provisional, solo para mover la barra al instante. NO es la verdad
 * de negocio: el backend la sobrescribe al reconciliar. Usa aritmética de punto
 * flotante a propósito porque es descartable y de solo presentación.
 */
function applyProvisionalContribution(goal: Goal, amount: string): Goal {
  const target = Number(goal.targetAmount);
  const current = Number(goal.currentAmount) + Number(amount);
  const remaining = Math.max(0, target - current);
  const percent =
    target > 0 ? Math.min(100, Math.max(0, (current / target) * 100)) : 0;
  return {
    ...goal,
    currentAmount: current.toFixed(2),
    remainingAmount: remaining.toFixed(2),
    progressPercent: percent,
  };
}
