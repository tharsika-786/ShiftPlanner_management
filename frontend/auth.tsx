import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { api } from "./api";
import { Employee } from "./types";

interface AuthCtx {
  user: Employee | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}
const Ctx = createContext<AuthCtx>(null!);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("sp_token")) return setLoading(false);
    api
      .get("/auth/me")
      .then((r) => setUser(r.data.user))
      .catch(() => localStorage.removeItem("sp_token"))
      .finally(() => setLoading(false));
  }, []);

  const accept = (data: { token: string; user: Employee }) => {
    localStorage.setItem("sp_token", data.token);
    setUser(data.user);
  };
  const login = async (email: string, password: string) => accept((await api.post("/auth/login", { email, password })).data);
  const register = async (name: string, email: string, password: string) =>
    accept((await api.post("/auth/register", { name, email, password })).data);
  const logout = () => {
    localStorage.removeItem("sp_token");
    setUser(null);
  };

  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>;
}
