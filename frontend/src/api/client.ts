import {
  ApiValidationError,
  ConfirmationRequiredError,
  type Contribution,
  type CreateContributionInput,
  type CreateGoalInput,
  type FieldError,
  type Goal,
  type PaginatedGoals,
  type ReactivateGoalInput,
  type UpdateGoalInput,
} from "./types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

// Fase 1: autenticación delegada. Enviamos un user_id de desarrollo fijo; en
// producción lo poblará el gateway tras validar el token.
const DEV_HEADERS: HeadersInit = {
  "x-user-id": "dev-user-0001",
};

async function parseError(res: Response): Promise<Error> {
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return new Error(`Error ${res.status}`);
  }

  if (
    res.status === 400 &&
    body &&
    typeof body === "object" &&
    Array.isArray((body as { errors?: unknown }).errors)
  ) {
    return new ApiValidationError(
      (body as { errors: FieldError[] }).errors,
    );
  }

  const message =
    (body as { message?: string })?.message ?? `Error ${res.status}`;

  if (
    res.status === 409 &&
    (body as { requiresConfirmation?: unknown })?.requiresConfirmation === true
  ) {
    return new ConfirmationRequiredError(message);
  }

  return new Error(message);
}

export async function fetchActiveGoals(): Promise<Goal[]> {
  const res = await fetch(`${BASE_URL}/v1/goals?status=active`, {
    headers: DEV_HEADERS,
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as Goal[];
}

export async function fetchAchievedGoals(
  cursor?: string | null,
): Promise<PaginatedGoals> {
  const params = new URLSearchParams({ status: "achieved" });
  if (cursor) {
    params.set("cursor", cursor);
  }
  const res = await fetch(`${BASE_URL}/v1/goals?${params.toString()}`, {
    headers: DEV_HEADERS,
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as PaginatedGoals;
}

export async function fetchAbandonedGoals(
  cursor?: string | null,
): Promise<PaginatedGoals> {
  const params = new URLSearchParams({ status: "abandoned" });
  if (cursor) {
    params.set("cursor", cursor);
  }
  const res = await fetch(`${BASE_URL}/v1/goals?${params.toString()}`, {
    headers: DEV_HEADERS,
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as PaginatedGoals;
}

export async function createGoal(input: CreateGoalInput): Promise<Goal> {
  const res = await fetch(`${BASE_URL}/v1/goals`, {
    method: "POST",
    headers: { ...DEV_HEADERS, "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as Goal;
}

export async function updateGoal(
  goalId: string,
  input: UpdateGoalInput,
): Promise<Goal> {
  const res = await fetch(`${BASE_URL}/v1/goals/${goalId}`, {
    method: "PATCH",
    headers: { ...DEV_HEADERS, "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as Goal;
}

export async function deleteGoal(goalId: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/v1/goals/${goalId}`, {
    method: "DELETE",
    headers: DEV_HEADERS,
  });
  if (!res.ok) {
    throw await parseError(res);
  }
}

export async function abandonGoal(goalId: string): Promise<Goal> {
  const res = await fetch(`${BASE_URL}/v1/goals/${goalId}/abandon`, {
    method: "POST",
    headers: DEV_HEADERS,
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as Goal;
}

export async function reactivateGoal(
  goalId: string,
  input: ReactivateGoalInput,
): Promise<Goal> {
  const res = await fetch(`${BASE_URL}/v1/goals/${goalId}/reactivate`, {
    method: "POST",
    headers: { ...DEV_HEADERS, "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as Goal;
}

export async function fetchContributions(
  goalId: string,
): Promise<Contribution[]> {
  const res = await fetch(`${BASE_URL}/v1/goals/${goalId}/contributions`, {
    headers: DEV_HEADERS,
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as Contribution[];
}

export async function createContribution(
  goalId: string,
  input: CreateContributionInput,
): Promise<Contribution> {
  const res = await fetch(`${BASE_URL}/v1/goals/${goalId}/contributions`, {
    method: "POST",
    headers: { ...DEV_HEADERS, "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as Contribution;
}
