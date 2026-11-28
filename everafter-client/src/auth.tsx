import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { api } from "./api";
import { User } from "./types";
interface Ctx { user: User | null; loading: boolean; login: (e: string, p: string) => Promise<void>; register: (n: string, e: string, p: string) => Promise<void>; logout: () => Promise<void> }
const A = createContext<Ctx>(null!);
export const useAuth = () => useContext(A);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true);
  useEffect(() => { api.get<User>("/auth/me").then(setUser).catch(() => setUser(null)).finally(() => setLoading(false)); }, []);
  return <A.Provider value={{ user, loading,
    login: async (email, password) => setUser(await api.post<User>("/auth/login", { email, password })),
    register: async (name, email, password) => setUser(await api.post<User>("/auth/register", { name, email, password })),
    logout: async () => { await api.post("/auth/logout"); setUser(null); } }}>{children}</A.Provider>;
}
