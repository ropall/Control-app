/**
 * Cursor opaco para la paginación de históricos (Logrados, Abandonadas). Es
 * puro serializado/deserializado: no conoce SQL ni Postgres. Codifica el par
 * `(completedAt, id)` que determina la posición en el orden `completed_at DESC,
 * id DESC` usado por la bóveda de "Logrados".
 */
export interface GoalCursor {
  completedAt: string;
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
    typeof (parsed as GoalCursor).completedAt !== "string" ||
    typeof (parsed as GoalCursor).id !== "string"
  ) {
    return null;
  }

  return { completedAt: (parsed as GoalCursor).completedAt, id: (parsed as GoalCursor).id };
}
