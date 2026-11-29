import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { api, sessionToken } from "./api";
import { User } from "./types";
type Authed = User & { token?: string };
interface Ctx { user: User | null; loading: boolean; login: (e: string, p: string) => Promise<void>; register: (n: string, e: string, p: string) => Promise<void>; logout: () => Promise<void> }
const A = createContext<Ctx>(null!);
export const useAuth = () => useContext(A);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true);
  // Keep the bearer token (used when the browser blocks the cross-site cookie) in sync.
  const apply = (u: Authed) => { if (u.token) sessionToken.set(u.token); const { token: _t, ...rest } = u; setUser(rest); };
  useEffect(() => {
    api.get<Authed>("/auth/me")
      .then(apply)
      .catch((e) => { if (e?.status === 401) sessionToken.set(""); setUser(null); })
      .finally(() => setLoading(false));
  }, []);
  return <A.Provider value={{ user, loading,
    login: async (email, password) => apply(await api.post<Authed>("/auth/login", { email, password })),
    register: async (name, email, password) => apply(await api.post<Authed>("/auth/register", { name, email, password })),
    logout: async () => { try { await api.post("/auth/logout"); } finally { sessionToken.set(""); setUser(null); } } }}>{children}</A.Provider>;
}
