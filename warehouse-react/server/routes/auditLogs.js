// server/routes/auditLogs.js
import express from "express";
import { db } from "../db.js";

const router = express.Router();

//
// GET all audit logs
//
router.get("/", (req, res) => {
  const query = `
    SELECT
      id,
      user_id,
      user_name,
      action,
      module,
      page,
      description,
      created_at
    FROM audit_logs
    ORDER BY created_at DESC
  `;

  db.query(query, (err, result) => {
    if (err) {
      console.error("❌ Audit logs fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    // Format for frontend (camelCase)
    const formatted = result.map(row => ({
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      action: row.action,
      module: row.module,
      page: row.page,
      description: row.description,
      createdAt: row.created_at
    }));

    res.json(formatted);
  });
});

//
// CREATE audit log
//
router.post("/", (req, res) => {
  const { user, action, module, page, description } = req.body;

  // Validate required fields
  if (!action || !module || !page || !description) {
    return res.status(400).json({ 
      message: "Action, module, page, and description are required" 
    });
  }

  const query = `
    INSERT INTO audit_logs
    (user_id, user_name, action, module, page, description, created_at)
    VALUES (?, ?, ?, ?, ?, ?, NOW())
  `;

  const values = [
    user?.id || null,
    user?.name || "System",
    action,
    module,
    page,
    description
  ];

  db.query(query, values, (err, result) => {
    if (err) {
      console.error("❌ Audit log insert error:", err);
      return res.status(500).json({ error: err.message });
    }

    res.status(201).json({
      id: result.insertId,
      message: "Audit log created successfully"
    });
  });
});

//
// GET audit logs by user
//
router.get("/user/:userId", (req, res) => {
  const { userId } = req.params;

  const query = `
    SELECT
      id,
      user_id,
      user_name,
      action,
      module,
      page,
      description,
      created_at
    FROM audit_logs
    WHERE user_id = ?
    ORDER BY created_at DESC
  `;

  db.query(query, [userId], (err, result) => {
    if (err) {
      console.error("❌ Audit logs by user fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    const formatted = result.map(row => ({
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      action: row.action,
      module: row.module,
      page: row.page,
      description: row.description,
      createdAt: row.created_at
    }));

    res.json(formatted);
  });
});

//
// GET audit logs by module
//
router.get("/module/:module", (req, res) => {
  const { module } = req.params;

  const query = `
    SELECT
      id,
      user_id,
      user_name,
      action,
      module,
      page,
      description,
      created_at
    FROM audit_logs
    WHERE module = ?
    ORDER BY created_at DESC
  `;

  db.query(query, [module], (err, result) => {
    if (err) {
      console.error("❌ Audit logs by module fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    const formatted = result.map(row => ({
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      action: row.action,
      module: row.module,
      page: row.page,
      description: row.description,
      createdAt: row.created_at
    }));

    res.json(formatted);
  });
});

//
// GET audit logs by date range
//
router.get("/range", (req, res) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ message: "Start date and end date are required" });
  }

  const query = `
    SELECT
      id,
      user_id,
      user_name,
      action,
      module,
      page,
      description,
      created_at
    FROM audit_logs
    WHERE DATE(created_at) BETWEEN ? AND ?
    ORDER BY created_at DESC
  `;

  db.query(query, [startDate, endDate], (err, result) => {
    if (err) {
      console.error("❌ Audit logs by date range fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    const formatted = result.map(row => ({
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      action: row.action,
      module: row.module,
      page: row.page,
      description: row.description,
      createdAt: row.created_at
    }));

    res.json(formatted);
  });
});

//
// GET audit logs by action type
//
router.get("/action/:action", (req, res) => {
  const { action } = req.params;

  const query = `
    SELECT
      id,
      user_id,
      user_name,
      action,
      module,
      page,
      description,
      created_at
    FROM audit_logs
    WHERE action = ?
    ORDER BY created_at DESC
  `;

  db.query(query, [action], (err, result) => {
    if (err) {
      console.error("❌ Audit logs by action fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    const formatted = result.map(row => ({
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      action: row.action,
      module: row.module,
      page: row.page,
      description: row.description,
      createdAt: row.created_at
    }));

    res.json(formatted);
  });
});

//
// GET recent audit logs (limit)
//
router.get("/recent/:limit", (req, res) => {
  const limit = parseInt(req.params.limit) || 50;

  const query = `
    SELECT
      id,
      user_id,
      user_name,
      action,
      module,
      page,
      description,
      created_at
    FROM audit_logs
    ORDER BY created_at DESC
    LIMIT ?
  `;

  db.query(query, [limit], (err, result) => {
    if (err) {
      console.error("❌ Recent audit logs fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    const formatted = result.map(row => ({
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      action: row.action,
      module: row.module,
      page: row.page,
      description: row.description,
      createdAt: row.created_at
    }));

    res.json(formatted);
  });
});

//
// GET audit log by ID
//
router.get("/:id", (req, res) => {
  const { id } = req.params;

  const query = `
    SELECT
      id,
      user_id,
      user_name,
      action,
      module,
      page,
      description,
      created_at
    FROM audit_logs
    WHERE id = ?
  `;

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("❌ Audit log fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ message: "Audit log not found" });
    }

    const formatted = {
      id: result[0].id,
      userId: result[0].user_id,
      userName: result[0].user_name,
      action: result[0].action,
      module: result[0].module,
      page: result[0].page,
      description: result[0].description,
      createdAt: result[0].created_at
    };

    res.json(formatted);
  });
});

//
// DELETE audit logs older than X days (admin only)
//
router.delete("/cleanup/:days", (req, res) => {
  const days = parseInt(req.params.days) || 30;

  const query = `
    DELETE FROM audit_logs
    WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)
  `;

  db.query(query, [days], async (err, result) => {
    if (err) {
      console.error("❌ Audit logs cleanup error:", err);
      return res.status(500).json({ error: err.message });
    }

    // Log the cleanup action
    const cleanupQuery = `
      INSERT INTO audit_logs
      (user_id, user_name, action, module, page, description, created_at)
      VALUES (?, ?, ?, ?, ?, ?, NOW())
    `;

    db.query(cleanupQuery, [
      null,
      "System",
      "CLEANUP",
      "AUDIT",
      "Audit Logs",
      `Cleaned up audit logs older than ${days} days (${result.affectedRows} rows deleted)`
    ]);

    res.json({
      message: `Successfully deleted ${result.affectedRows} audit log entries older than ${days} days`
    });
  });
});

export default router;