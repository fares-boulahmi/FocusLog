import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined: still loading
  useEffect(() => {
    const out = () => setUser(false);
    window.addEventListener("auth:logout", out);
    if (localStorage.getItem("token"))
      api.get("/auth/me").then((res) => setUser(res.data.user), out);
    else out();
    return () => window.removeEventListener("auth:logout", out);
  }, []);
  const loginWithGoogle = async (credential) => {
    const { data } = await api.post("/auth/google", { credential });
    localStorage.setItem("token", data.token);
    setUser(data.user);
  };
  const logout = () => {
    localStorage.removeItem("token");
    setUser(false);
  };
  return (
    <AuthContext.Provider value={{ user, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
