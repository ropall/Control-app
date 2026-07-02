import { useActiveGoals } from "../hooks/useGoals";
import { GoalCard } from "./GoalCard";

export function GoalList() {
  const { data: goals, isPending, isError, error } = useActiveGoals();

  if (isPending) {
    return <p className="text-slate-500">Cargando metas…</p>;
  }

  if (isError) {
    return (
      <p className="text-red-600">
        No se pudieron cargar las metas: {error.message}
      </p>
    );
  }

  if (goals.length === 0) {
    return (
      <p className="text-slate-500">
        Aún no tienes metas activas. ¡Crea la primera!
      </p>
    );
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
      {goals.map((goal) => (
        <GoalCard key={goal.id} goal={goal} />
      ))}
    </div>
  );
}
