import { useContext } from "react";

import { AuthContext } from "./AuthContext";

/* Accès à l'utilisateur connecté et aux actions de connexion */
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  }

  return context;
}