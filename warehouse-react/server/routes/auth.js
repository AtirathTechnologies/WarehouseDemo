import express from "express";
import { db } from "../db.js";

console.log("AUTH ROUTE FILE LOADED");

const router = express.Router();

router.post("/login", (req, res) => {

  console.log("===== LOGIN REQUEST =====");
  console.log("BODY:", req.body);

  const { email, password } = req.body || {};

  if (!email || !password) {
    console.log("Missing email/password");
    return res.status(400).json({ message: "Email and password required" });
  }

  const query = `
    SELECT 
      id,
      fullName,
      email,
      password,
      role,
      status,
      department,
      phone
    FROM users
    WHERE email = ?
    LIMIT 1
  `;

  console.log("QUERY:", query);
  console.log("PARAM:", email);

  db.query(query, [email], (err, result) => {

    if (err) {
  console.error("MYSQL ERROR FULL:", err);
  return res.status(500).json({
    error: err.message,
    sql: err.sql
  });
}

    console.log("DB RESULT:", result);

    if (!result.length) {
      return res.status(401).json({ message: "User not found" });
    }

    const user = result[0];

    if (user.password !== password) {
      return res.status(401).json({ message: "Invalid password" });
    }

    if (user.status === "Disabled") {
      return res.status(403).json({
        message: "Account disabled"
      });
    }

    // update last active safely
    db.query(
      "UPDATE users SET last_active = NOW() WHERE id = ?",
      [user.id],
      (err) => {
        if (err) console.log("Last active update error:", err);
      }
    );

    res.json({
      message: "Login successful",
      user
    });

  });

});

export default router;