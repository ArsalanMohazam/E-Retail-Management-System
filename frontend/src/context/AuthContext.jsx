import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/auth/me");
      const resolvedUser = res.data?.user || res.data?.data || res.data || null;
      setUser(resolvedUser && resolvedUser._id ? resolvedUser : resolvedUser);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    const loggedInUser = res.data?.user || res.data?.data || res.data || null;
    if (loggedInUser) {
      setUser(loggedInUser);
    } else {
      await checkSession();
    }
    return loggedInUser;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore network/logout errors and clear local auth state cleanly
    } finally {
      setUser(null);
    }
  };

  const role = user?.role || null;
  const isAuthenticated = Boolean(user);
  const hasRole = (...allowedRoles) =>
    Boolean(role && allowedRoles.includes(role));

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        isAuthenticated,
        hasRole,
        login,
        logout,
        refreshUser: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
};
