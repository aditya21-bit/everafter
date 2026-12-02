import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { api, sessionToken } from "./api";
import { User } from "./types";

type Authed = User & { token?: string };
interface AuthConfig { googleClientId: string; emailEnabled: boolean }
interface Ctx {
  user: User | null;
  loading: boolean;
  config: AuthConfig;
  login: (e: string, p: string) => Promise<User>;
  register: (n: string, e: string, p: string) => Promise<User>;
  loginWithGoogle: (credential: string) => Promise<User>;
  verifyEmail: (code: string) => Promise<User>;
  resendVerification: () => Promise<void>;
  resetPassword: (email: string, code: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

const A = createContext<Ctx>(null!);
export const useAuth = () => useContext(A);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<AuthConfig>({
    googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "",
    emailEnabled: false,
  });

  // Keep the bearer token (used when the browser blocks the cross-site cookie) in sync.
  const apply = (u: Authed): User => {
    if (u.token) sessionToken.set(u.token);
    const { token: _t, ...rest } = u;
    setUser(rest);
    return rest;
  };

  useEffect(() => {
    api.get<AuthConfig>("/auth/config")
      .then((c) => setConfig((prev) => ({
        googleClientId: c.googleClientId || prev.googleClientId,
        emailEnabled: c.emailEnabled,
      })))
      .catch(() => undefined);

    api.get<Authed>("/auth/me")
      .then(apply)
      .catch((e) => { if (e?.status === 401) sessionToken.set(""); setUser(null); })
      .finally(() => setLoading(false));
  }, []);

  return (
    <A.Provider value={{
      user,
      loading,
      config,
      login: async (email, password) => apply(await api.post<Authed>("/auth/login", { email, password })),
      register: async (name, email, password) => apply(await api.post<Authed>("/auth/register", { name, email, password })),
      loginWithGoogle: async (credential) => apply(await api.post<Authed>("/auth/google", { credential })),
      verifyEmail: async (code) => apply(await api.post<Authed>("/auth/verify-email", { code })),
      resendVerification: async () => { await api.post("/auth/resend-verification"); },
      resetPassword: async (email, code, password) => apply(await api.post<Authed>("/auth/reset-password", { email, code, password })),
      logout: async () => { try { await api.post("/auth/logout"); } finally { sessionToken.set(""); setUser(null); } },
    }}>
      {children}
    </A.Provider>
  );
}
