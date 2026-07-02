/**
 * Cursor opaco para la paginación de históricos (Logrados, Abandonadas). Es
 * puro serializado/deserializado: no conoce SQL ni Postgres. Codifica el par
 * `(at, id)` que determina la posición en el orden `<columna> DESC, id DESC`
 * usado por cada bóveda (`completed_at` en Logrados, `abandoned_at` en
 * Abandonadas): ambas comparten la misma forma de cursor porque solo difieren
 * en qué columna de timestamp ordenan.
 */
export interface GoalCursor {
  at: string;
  id: string;
}

export function encodeGoalCursor(cursor: GoalCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

/** `null` si el cursor está corrupto o no tiene la forma esperada. */
export function decodeGoalCursor(raw: string): GoalCursor | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as GoalCursor).at !== "string" ||
    typeof (parsed as GoalCursor).id !== "string"
  ) {
    return null;
  }

  return { at: (parsed as GoalCursor).at, id: (parsed as GoalCursor).id };
}
