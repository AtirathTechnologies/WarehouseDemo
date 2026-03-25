import express from "express";
import { db } from "../db.js";

const router = express.Router();


// GET all reports
router.get("/", (req, res) => {

  db.query(
    "SELECT * FROM reports ORDER BY generated_at DESC",
    (err, result) => {

      if (err)
        return res.status(500).json({ error: err.message });

      const data = result.map(r => ({
        id: r.id,
        type: r.type,
        params: JSON.parse(r.params || "{}"),
        generatedAt: r.generated_at,
        generatedBy: r.generated_by,
        size: r.size
      }));

      res.json(data);

    }
  );

});


// CREATE report
router.post("/", (req, res) => {

  const { type, params, generatedBy, size } = req.body;

  db.query(
    `INSERT INTO reports (type, params, generated_by, size)
     VALUES (?, ?, ?, ?)`,
    [
      type,
      JSON.stringify(params),
      generatedBy,
      size
    ],
    (err, result) => {

      if (err)
        return res.status(500).json({ error: err.message });

      res.json({
        id: result.insertId,
        message: "Report saved"
      });

    }
  );

});


export default router;