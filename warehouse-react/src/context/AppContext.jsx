import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/api";   // ✅ use backend API instead of Firebase

const AppContext = createContext(null);

export function AppProvider({ children }) {

  // ===============================
  // USER AUTH STATE
  // ===============================
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("currentUser");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // ===============================
  // USER RULES (FROM BACKEND)
  // ===============================
  const [userRules, setUserRules] = useState(() => {
    const saved = localStorage.getItem("userRules");
    return saved ? JSON.parse(saved) : {};
  });

  // ===============================
  // AUDIT VISIBILITY RULES
  // ===============================
  const [auditVisibilityRules, setAuditVisibilityRules] = useState(() => {
    const saved = localStorage.getItem("auditVisibilityRules");
    return saved ? JSON.parse(saved) : null;
  });

  const [loading, setLoading] = useState(true);

  // ===============================
  // LOGIN
  // ===============================
  const login = (userData) => {

    setUser(userData);
    localStorage.setItem("currentUser", JSON.stringify(userData));

    // ✅ FIXED: Store permissions with roles wrapper
    if (userData.permissions) {
      const rulesWithRoles = { roles: userData.permissions };
      setUserRules(rulesWithRoles);
      localStorage.setItem(
        "userRules",
        JSON.stringify(rulesWithRoles)
      );
    }

    // ✅ audit visibility rules from backend login response
    if (userData.auditVisibilityRules) {
      setAuditVisibilityRules(userData.auditVisibilityRules);
      localStorage.setItem(
        "auditVisibilityRules",
        JSON.stringify(userData.auditVisibilityRules)
      );
    }

  };

  // ===============================
  // LOGOUT
  // ===============================
  const logout = () => {

    setUser(null);
    setUserRules({});
    setAuditVisibilityRules(null);

    localStorage.removeItem("currentUser");
    localStorage.removeItem("userRules");
    localStorage.removeItem("auditVisibilityRules");

  };

  // ===============================
  // LOAD RULES FROM BACKEND
  // ===============================
  useEffect(() => {

    async function loadSettings() {

      try {

        // Only load if user exists
        if (!user) {
          setLoading(false);
          return;
        }
        
        // ✅ FIXED: Load user rules from backend
        const rules = await api.getSetting("userRules");
        
        if (rules?.roles) {
          setUserRules(rules);
          localStorage.setItem("userRules", JSON.stringify(rules));
          console.log("✅ User rules loaded:", rules);
        } else if (rules) {
          // Handle case where rules exist but don't have roles structure
          console.warn("User rules missing 'roles' property:", rules);
          setUserRules({ roles: rules });
          localStorage.setItem("userRules", JSON.stringify({ roles: rules }));
        }
        
        // Load audit visibility rules
        const auditVisibility = await api.getSetting("auditVisibility");

        if (auditVisibility) {
          setAuditVisibilityRules(auditVisibility);
          localStorage.setItem(
            "auditVisibilityRules",
            JSON.stringify(auditVisibility)
          );
          console.log("✅ Audit visibility rules loaded:", auditVisibility);
        }

      }
      catch (err) {
        console.warn("Settings load skipped or failed:", err.message);
      }
      finally {
        setLoading(false);
      }

    }

    loadSettings();

  }, [user]); // ✅ Added user dependency - reload when user changes

  return (

    <AppContext.Provider
      value={{
        user,
        userRules,
        auditVisibilityRules,
        login,
        logout,
        loading
      }}
    >

      {children}

    </AppContext.Provider>

  );

}

export function useApp() {

  const ctx = useContext(AppContext);

  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }

  return ctx;

}