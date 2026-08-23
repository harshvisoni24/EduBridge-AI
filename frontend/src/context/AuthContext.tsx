import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { User, Role, Language, EducationalLevel } from "@/types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: Role;
  preferredLanguage?: Language;
  educationalLevel?: EducationalLevel;
  schoolName?: string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("edubridge_token");
    const cachedUser = localStorage.getItem("edubridge_user");
    if (token && cachedUser) {
      try {
        setUser(JSON.parse(cachedUser));
      } catch {
        localStorage.removeItem("edubridge_user");
      }
    }
    setLoading(false);
  }, []);

  async function login(email: string, password: string) {
    try {
      const res = await api.post("/auth/login", { email, password });
      const { user, token } = res.data.data;
      localStorage.setItem("edubridge_token", token);
      localStorage.setItem("edubridge_user", JSON.stringify(user));
      setUser(user);
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  }

  async function register(payload: RegisterPayload) {
    try {
      const res = await api.post("/auth/register", payload);
      const { user, token } = res.data.data;
      localStorage.setItem("edubridge_token", token);
      localStorage.setItem("edubridge_user", JSON.stringify(user));
      setUser(user);
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  }

  function logout() {
    localStorage.removeItem("edubridge_token");
    localStorage.removeItem("edubridge_user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
