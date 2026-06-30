import { test } from "node:test";
import assert from "node:assert/strict";

import { sortActiveGoals, type SortableGoal } from "./goal-sorter";

/**
 * Helper para construir un item ordenable mínimo. Los campos no relevantes para
 * el orden (id como etiqueta) se llevan aparte para poder afirmar el resultado.
 */
function goal(
  id: string,
  fields: Partial<SortableGoal & { id: string }> = {},
): SortableGoal & { id: string } {
  return {
    id,
    isOverdue: false,
    deadline: "2026-12-31",
    createdAt: "2026-01-01T00:00:00.000Z",
    ...fields,
  };
}

function ids<T extends { id: string }>(goals: T[]): string[] {
  return goals.map((g) => g.id);
}

test("las vencidas van al tope, por encima de las no vencidas", () => {
  const sorted = sortActiveGoals([
    goal("futura", { isOverdue: false, deadline: "2026-12-31" }),
    goal("vencida", { isOverdue: true, deadline: "2026-06-01" }),
  ]);
  assert.deepEqual(ids(sorted), ["vencida", "futura"]);
});

test("una vencida con fecha lejana sigue por encima de una no vencida cercana", () => {
  // La urgencia (vencida) manda sobre la cercanía de la fecha.
  const sorted = sortActiveGoals([
    goal("no-vencida-cercana", { isOverdue: false, deadline: "2026-07-01" }),
    goal("vencida-lejana", { isOverdue: true, deadline: "2026-01-01" }),
  ]);
  assert.deepEqual(ids(sorted), ["vencida-lejana", "no-vencida-cercana"]);
});

test("dentro del mismo grupo se ordena por deadline ascendente", () => {
  const sorted = sortActiveGoals([
    goal("c", { deadline: "2026-12-31" }),
    goal("a", { deadline: "2026-08-01" }),
    goal("b", { deadline: "2026-10-15" }),
  ]);
  assert.deepEqual(ids(sorted), ["a", "b", "c"]);
});

test("las vencidas entre sí también se ordenan por deadline ascendente", () => {
  const sorted = sortActiveGoals([
    goal("v2", { isOverdue: true, deadline: "2026-05-01" }),
    goal("v1", { isOverdue: true, deadline: "2026-03-01" }),
  ]);
  assert.deepEqual(ids(sorted), ["v1", "v2"]);
});

test("empate de fecha se resuelve de forma determinista por created_at", () => {
  const sorted = sortActiveGoals([
    goal("nueva", {
      deadline: "2026-09-01",
      createdAt: "2026-02-10T00:00:00.000Z",
    }),
    goal("vieja", {
      deadline: "2026-09-01",
      createdAt: "2026-01-05T00:00:00.000Z",
    }),
  ]);
  assert.deepEqual(ids(sorted), ["vieja", "nueva"]);
});

test("el orden es estable: empate total conserva el orden de entrada", () => {
  const sorted = sortActiveGoals([
    goal("primero", { deadline: "2026-09-01", createdAt: "2026-01-01T00:00:00.000Z" }),
    goal("segundo", { deadline: "2026-09-01", createdAt: "2026-01-01T00:00:00.000Z" }),
    goal("tercero", { deadline: "2026-09-01", createdAt: "2026-01-01T00:00:00.000Z" }),
  ]);
  assert.deepEqual(ids(sorted), ["primero", "segundo", "tercero"]);
});

test("no muta el arreglo de entrada (función pura)", () => {
  const input = [
    goal("b", { deadline: "2026-10-01" }),
    goal("a", { deadline: "2026-08-01" }),
  ];
  const snapshot = ids(input);
  sortActiveGoals(input);
  assert.deepEqual(ids(input), snapshot);
});

test("un arreglo vacío devuelve un arreglo vacío", () => {
  assert.deepEqual(sortActiveGoals([]), []);
});

test("caso combinado: vencidas al tope por fecha, luego activas por fecha", () => {
  const sorted = sortActiveGoals([
    goal("activa-lejana", { isOverdue: false, deadline: "2027-01-01" }),
    goal("vencida-reciente", { isOverdue: true, deadline: "2026-06-20" }),
    goal("activa-cercana", { isOverdue: false, deadline: "2026-08-01" }),
    goal("vencida-antigua", { isOverdue: true, deadline: "2026-02-01" }),
  ]);
  assert.deepEqual(ids(sorted), [
    "vencida-antigua",
    "vencida-reciente",
    "activa-cercana",
    "activa-lejana",
  ]);
});
