import express from "express";
import { db } from "../db.js";

const router = express.Router();

// ======================
// INVENTORY (REALTIME VIEW)
// ======================
router.get("/", (req, res) => {
  const { search = "", warehouse = "all" } = req.query;

  let query = `
    SELECT
      p.sku,
      p.name,
      b.name AS brand,
      p.warehouse,
      p.unit,

      IFNULL((
        SELECT SUM(quantity)
        FROM stock_in
        WHERE product_id = p.id
      ),0)

      -

      IFNULL((
        SELECT SUM(quantity)
        FROM stock_out
        WHERE product_id = p.id
      ),0)

      AS qty

    FROM products p
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE p.status = 'Active'
  `;

  const params = [];

  if (warehouse !== "all") {
    query += " AND p.warehouse = ?";
    params.push(warehouse);
  }

  if (search) {
    query += " AND (p.sku LIKE ? OR p.name LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }

  query += `
    ORDER BY p.name ASC
  `;

  console.log("🔎 INVENTORY QUERY:", query);
  console.log("🔎 PARAMS:", params);

  db.query(query, params, (err, results) => {
    if (err) {
      console.error("❌ Inventory fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    console.log("📦 INVENTORY RESULT:", results);

    res.json(results);
  });
});

// ======================
// GET ALL WAREHOUSES (FOR FILTER DROPDOWN)
// ======================
router.get("/warehouses", (req, res) => {
  db.query(
    "SELECT name FROM warehouses ORDER BY name",
    (err, results) => {
      if (err) {
        console.error("❌ Warehouse fetch error:", err);
        return res.status(500).json({ error: err.message });
      }

      const warehouses = results.map(r => r.name);
      res.json(warehouses);
    }
  );
});

export default router;