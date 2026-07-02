import { useState } from "react";

import { AbandonedGoalList } from "./components/AbandonedGoalList";
import { AchievedGoalList } from "./components/AchievedGoalList";
import { CreateGoalForm } from "./components/CreateGoalForm";
import { GoalList } from "./components/GoalList";

type Section = "active" | "achieved" | "abandoned";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "active", label: "Activas" },
  { id: "achieved", label: "Logrados" },
  { id: "abandoned", label: "Abandonadas" },
];

export function App() {
  const [section, setSection] = useState<Section>("active");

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
            <nav className="mb-4 flex gap-2 border-b border-slate-200">
              {SECTIONS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`px-3 py-2.5 text-sm font-semibold ${
                    section === tab.id
                      ? "border-b-2 border-sky-600 text-sky-700"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
            {section === "active" && <GoalList />}
            {section === "achieved" && <AchievedGoalList />}
            {section === "abandoned" && <AbandonedGoalList />}
          </section>
        </main>
      </div>
    </div>
  );
}
