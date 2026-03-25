// server/routes/lowstock.js
import express from "express";
import { db } from "../db.js";

const router = express.Router();

/*
===============================
LOW STOCK PRODUCTS
===============================
*/

router.get("/", (req, res) => {

  console.log("🔎 LOW STOCK API CALLED");

  const sql = `
  SELECT
    p.id,
    p.sku,
    p.name,
    b.name AS brand,
    p.warehouse,
    p.unit,
    (
      IFNULL(
        (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
      )
      -
      IFNULL(
        (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
      )
    ) AS available,
    p.minStock
  FROM products p
  LEFT JOIN brands b ON b.id = p.brand_id
  WHERE p.status = 'Active'
  HAVING available <= IFNULL(p.minStock, 0)
  ORDER BY available ASC
  `;

  console.log("📄 LOW STOCK QUERY:", sql);

  db.query(sql, (err, result) => {
    if (err) {
      console.error("❌ LOW STOCK ERROR:", err);
      return res.status(500).json({ error: err.message });
    }

    console.log("📦 LOW STOCK RESULT:", result);

    // Debug: Log each item for verification
    if (result && result.length > 0) {
      result.forEach(r => {
        console.log(
          `CHECK -> ${r.name} | available=${r.available} | minStock=${r.minStock}`
        );
      });
    } else {
      console.log("⚠️ No low stock items found");
    }

    res.json(result);
  });
});

export default router;