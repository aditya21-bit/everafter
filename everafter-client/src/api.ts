const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(public status: number, message: string, public data?: any) { super(message); }
}

// When the client and API are on different sites (Render static site -> Render API),
// browsers drop the session cookie. The server also accepts the session id as a
// bearer token, which we keep here and send with every request.
const TOKEN_KEY = "ea.session";
export const sessionToken = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) ?? ""; } catch { return ""; } },
  set: (token: string) => {
    try { token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY); } catch { /* storage disabled */ }
  },
};

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  const token = sessionToken.get();
  const headers: Record<string, string> = {};
  if (body && !form) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  let r: Response;
  try {
    r = await fetch(`${BASE}/api${path}`, {
      method,
      credentials: "include",
      headers,
      body: body ? (form ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError(0, "We couldn't reach EverAfter. Check your connection and try again.");
  }
  if (r.status === 204) return undefined as T;
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, d.error ?? "Something went wrong. Please try again.", d);
  // Login and the public card actions hand back a session id so a client on another
  // origin can keep the session even when the browser blocks the cookie.
  if (d && typeof d === "object" && typeof d.token === "string" && d.token) sessionToken.set(d.token);
  return d as T;
}

export const api = {
  get: <T,>(p: string) => req<T>("GET", p),
  post: <T,>(p: string, b?: unknown) => req<T>("POST", p, b ?? {}),
  put: <T,>(p: string, b: unknown) => req<T>("PUT", p, b),
  patch: <T,>(p: string, b: unknown) => req<T>("PATCH", p, b),
  del: (p: string) => req<void>("DELETE", p),
};
