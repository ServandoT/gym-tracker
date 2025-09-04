"use client";

import { useEffect, useState, useContext, createContext } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "@/lib/firebase";

// Tipo del contexto
type AuthContextType = {
  user: User | null;
  loading: boolean;
};

// Creamos el contexto
const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
});

// Proveedor para envolver la app
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook para acceder al contexto
export function useAuth() {
  return useContext(AuthContext);
}
