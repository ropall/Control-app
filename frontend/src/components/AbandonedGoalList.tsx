import { useAbandonedGoals } from "../hooks/useGoals";
import { AbandonedGoalCard } from "./AbandonedGoalCard";

/** Sección "Abandonadas": historial paginado por cursor, más recientes primero. */
export function AbandonedGoalList() {
  const {
    data,
    isPending,
    isError,
    error,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useAbandonedGoals();

  if (isPending) {
    return <p className="text-slate-500">Cargando metas abandonadas…</p>;
  }

  if (isError) {
    return (
      <p className="text-red-600">
        No se pudieron cargar las metas abandonadas: {error.message}
      </p>
    );
  }

  const goals = data.pages.flatMap((page) => page.items);

  if (goals.length === 0) {
    return <p className="text-slate-500">No tienes metas abandonadas.</p>;
  }

  return (
    <div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
        {goals.map((goal) => (
          <AbandonedGoalCard key={goal.id} goal={goal} />
        ))}
      </div>

      {hasNextPage && (
        <button
          type="button"
          onClick={() => void fetchNextPage()}
          disabled={isFetchingNextPage}
          className="mt-4 w-full rounded-lg border border-slate-200 bg-white py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          {isFetchingNextPage ? "Cargando…" : "Cargar más"}
        </button>
      )}
    </div>
  );
}
