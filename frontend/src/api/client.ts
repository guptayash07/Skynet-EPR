export type UserSim = {
  id: number;
  label: string;
  role: "admin" | "instructor" | "student";
};

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { userId: number }
): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
      "x-user-id": String(options.userId)
    }
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed: ${res.status}`);
  }

  return (await res.json()) as T;
}

