import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, setUnauthorizedHandler, tokenStore } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(tokenStore.get() ? "loading" : "guest");
  const queryClient = useQueryClient();

  const clear = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus("guest");
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => clear());
    if (!tokenStore.get()) return;
    let cancelled = false;
    api.get("/api/auth/me")
      .then((d) => { if (!cancelled) { setUser(d.user); setStatus("authed"); } })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) clear();
        else setStatus("error");
      });
    return () => { cancelled = true; };
  }, [clear]);

  const accept = useCallback((data) => {
    tokenStore.set(data.token);
    queryClient.clear();
    setUser(data.user);
    setStatus("authed");
    return data.user;
  }, [queryClient]);

  const value = useMemo(() => ({
    user,
    status,
    login: async (email, password) => accept(await api.post("/api/auth/login", { email, password })),
    signup: async (body) => accept(await api.post("/api/auth/signup", body)),
    logout: clear,
    setUser,
    replaceToken: (t) => tokenStore.set(t),
    retry: () => window.location.reload(),
  }), [user, status, accept, clear]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
