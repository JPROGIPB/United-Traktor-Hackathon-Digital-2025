import React, { createContext, useContext, useState, useEffect } from "react";
import { onAuthStateChange, getCurrentUser } from "../services/AuthService";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    // avoid hard crash in case provider is not mounted (useful during HMR/dev)
    // still log a helpful warning for debugging
    // Provide safe defaults so components can render without throwing.
    // NOTE: ideally the app should ensure AuthProvider wraps the tree.
    // This defensive fallback prevents the whole app from crashing.
    // eslint-disable-next-line no-console
    console.warn('useAuth used without AuthProvider - returning safe defaults');
    return {
      user: null,
      loading: false,
      isAuthenticated: false,
      setUser: () => {},
      setIsAuthenticated: () => {},
    };
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      setUser(user);
      setIsAuthenticated(!!user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated,
    setUser,
    setIsAuthenticated,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};



