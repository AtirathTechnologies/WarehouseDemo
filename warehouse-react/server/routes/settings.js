import express from "express";
import { db } from "../db.js";

const router = express.Router();


// GET setting
router.get("/:key", (req, res) => {

  const key = req.params.key;

  db.query(
    "SELECT setting_value FROM settings WHERE setting_key=?",
    [key],
    (err, result) => {

      if (err)
        return res.status(500).json({ error: err.message });

      if (result.length === 0)
        return res.json(null);

      res.json(JSON.parse(result[0].setting_value));

    }
  );

});


// SAVE setting
router.post("/:key", (req, res) => {

  const key = req.params.key;

  const value = JSON.stringify(req.body);

  const query = `
    INSERT INTO settings (setting_key, setting_value)
    VALUES (?, ?)
    ON DUPLICATE KEY UPDATE setting_value=?
  `;

  db.query(query, [key, value, value], (err) => {

    if (err)
      return res.status(500).json({ error: err.message });

    res.json({ message: "Setting saved" });

  });

});


export default router;