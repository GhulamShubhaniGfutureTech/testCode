"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { auth as authApi } from "./api";

interface User {
  id: string;
  email: string;
  role: "FAN" | "CREATOR" | "ADMIN";
  creator?: {
    verificationStatus: "PENDING" | "APPROVED" | "REJECTED";
    disabled: boolean;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, role: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem("fanhouse_token");
    if (storedToken) {
      setToken(storedToken);
      authApi
        .me(storedToken)
        .then((userData) => {
          setUser(userData);
        })
        .catch(() => {
          localStorage.removeItem("fanhouse_token");
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const result = await authApi.login(email, password);
    localStorage.setItem("fanhouse_token", result.token);
    setToken(result.token);
    setUser(result.user);
  };

  const register = async (email: string, password: string, role: string) => {
    const result = await authApi.register(email, password, role);
    localStorage.setItem("fanhouse_token", result.token);
    setToken(result.token);
    setUser(result.user);
  };

  const logout = () => {
    localStorage.removeItem("fanhouse_token");
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    if (token) {
      const userData = await authApi.me(token);
      setUser(userData);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

