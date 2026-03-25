import express from "express";
import { db } from "../db.js";

const router = express.Router();

// GET notifications for user
router.get("/:userId", (req, res) => {

  const { userId } = req.params;

  db.query(
    `SELECT * FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT 30`,
    [userId],
    (err, result) => {

      if (err)
        return res.status(500).json({ error: err.message });

      const formatted = result.map(n => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.type,
        priority: n.priority,
        read: Boolean(n.read),
        createdAt: n.created_at
      }));

      res.json(formatted);

    }
  );

});

// CREATE notification
router.post("/", (req, res) => {

  const { userId, title, message, type, priority } = req.body;

  db.query(
    `INSERT INTO notifications
     (user_id, title, message, type, priority, read, created_at)
     VALUES (?, ?, ?, ?, ?, 0, NOW())`,
    [userId, title, message, type, priority],
    (err, result) => {

      if (err)
        return res.status(500).json({ error: err.message });

      res.json({ id: result.insertId });

    }
  );

});

// mark read
router.put("/:id/read", (req, res) => {

  const { id } = req.params;

  db.query(
    "UPDATE notifications SET read=1 WHERE id=?",
    [id],
    err => {

      if (err)
        return res.status(500).json({ error: err.message });

      res.json({ success: true });

    }
  );

});

export default router;