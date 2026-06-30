import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createGoal, fetchActiveGoals } from "../api/client";
import type { CreateGoalInput } from "../api/types";

const ACTIVE_GOALS_KEY = ["goals", "active"] as const;

/** Lista de metas activas del usuario. */
export function useActiveGoals() {
  return useQuery({
    queryKey: ACTIVE_GOALS_KEY,
    queryFn: fetchActiveGoals,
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
