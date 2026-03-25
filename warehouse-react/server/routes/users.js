import express from "express";
import { db } from "../db.js";

const router = express.Router();


// GET all users
router.get("/", (req, res) => {

  db.query(`
    SELECT 
      id,
      fullName,
      email,
      password,
      role,
      status,
      department,
      phone,
      last_active AS lastActive,
      created_at AS createdAt
    FROM users
    ORDER BY created_at DESC
  `, (err, result) => {

    if (err)
      return res.status(500).json({ error: err.message });

    res.json(result);

  });

});

// GET user by ID
router.get("/:id", (req, res) => {

  const { id } = req.params;

  db.query(
    `
    SELECT 
      id,
      fullName,
      email,
      role,
      status,
      department,
      phone,
      last_active AS lastActive,
      created_at AS createdAt
    FROM users
    WHERE id = ?
    `,
    [id],
    (err, result) => {

      if (err)
        return res.status(500).json({ error: err.message });

      if (result.length === 0)
        return res.status(404).json({ error: "User not found" });

      res.json(result[0]);

    }
  );

});


// CREATE user
router.post("/", (req, res) => {

  const {
    fullName,
    email,
    password,
    role,
    status,
    department,
    phone
  } = req.body;


  const query = `
    INSERT INTO users
    (fullName, email, password, role, status, department, phone, created_at)
    VALUES (?,?,?,?,?,?,?,NOW())
  `;

  db.query(query, [

    fullName,
    email,
    password,
    role,
    status,
    department,
    phone

  ], (err, result) => {

    if (err)
      return res.status(500).json({ error: err.message });

    res.json({
      id: result.insertId,
      message: "User created successfully"
    });

  });

});


// UPDATE user
router.put("/:id", (req, res) => {

  const { id } = req.params;

  const {
    fullName,
    email,
    password,
    role,
    status,
    department,
    phone
  } = req.body;


  const query = `
    UPDATE users SET
    fullName=?,
    email=?,
    password=?,
    role=?,
    status=?,
    department=?,
    phone=?,
    updated_at=NOW()
    WHERE id=?
  `;


  db.query(query, [

    fullName,
    email,
    password,
    role,
    status,
    department,
    phone,
    id

  ], (err) => {

    if (err)
      return res.status(500).json({ error: err.message });

    res.json({
      message: "User updated successfully"
    });

  });

});


// DELETE user
router.delete("/:id", (req, res) => {

  const { id } = req.params;

  db.query(
    "DELETE FROM users WHERE id=?",
    [id],
    (err) => {

      if (err)
        return res.status(500).json({ error: err.message });

      res.json({
        message: "User deleted successfully"
      });

    }
  );

});

export default router;