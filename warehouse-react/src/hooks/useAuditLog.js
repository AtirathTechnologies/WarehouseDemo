// src/hooks/useAuditLog.js

export const useAuditLog = () => {

  const logAudit = async ({ user, action, module, page, description }) => {

    try {

      await fetch("http://localhost:5050/api/audit-logs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({

          user: user?.email || user?.name || "Unknown",

          action,

          module,

          page: page || module || "Unknown",

          description

        })
      });

      console.log(`✅ Audit logged: ${action} on ${page || module}`);

    } catch (error) {

      console.error("❌ Failed to write audit log:", error);

    }

  };

  return { logAudit };

};