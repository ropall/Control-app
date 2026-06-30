import { CreateGoalForm } from "./components/CreateGoalForm";
import { GoalList } from "./components/GoalList";

export function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Metas de Ahorro</h1>
          <p className="text-slate-500">
            Crea metas y sigue tu progreso de un vistazo.
          </p>
        </header>

        <main className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_1fr]">
          <aside>
            <CreateGoalForm />
          </aside>
          <section>
            <h2 className="mb-4 text-lg font-semibold text-slate-800">
              Metas activas
            </h2>
            <GoalList />
          </section>
        </main>
      </div>
    </div>
  );
}
