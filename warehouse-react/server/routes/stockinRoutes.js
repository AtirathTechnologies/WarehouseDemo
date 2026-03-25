import express from "express";
import { db } from "../db.js";

const router = express.Router();

/* ===============================
   GET ALL STOCK IN (WITH SUPPLIER AND BRAND NAMES)
================================ */
console.log("🔥 NEW STOCKIN API RUNNING");
router.get("/", async (req, res) => {
  console.log("🔥 FINAL STOCKIN API RUNNING");

  try {
    const [rows] = await db.promise().query(`
      SELECT 
        si.id,
        si.barcode,

        -- ✅ FIX NAME
        si.product_name,

        si.sku,
        si.quantity,
        si.unit,
        si.location,

        -- ✅ FIX DATE
        si.created_at,

        IFNULL(si.warehouse, 'N/A') AS warehouse,

        -- ✅ JOIN BRAND
        b.name AS brand_name,

        -- ✅ JOIN SUPPLIER
        sup.name AS supplier_name

      FROM stock_in si

      LEFT JOIN products p ON si.product_id = p.id
      LEFT JOIN brands b ON p.brand_id = b.id
      LEFT JOIN suppliers sup ON si.supplier = sup.id

      ORDER BY si.created_at DESC
    `);

    console.log("🔥 FIXED RESPONSE:", rows);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});
/* ===============================
   ADD STOCK IN
================================ */
router.post("/", async (req, res) => {
  const {
    productId,
    productName,
    brand,
    sku,
    category,
    warehouse,
    quantity,
    unit,
    supplier,
    invoice,
    batch,
    expiry,
    location,
    remarks,
    date
  } = req.body;

  const barcode = "STK-" + Date.now();

  try {
    // Clean location by removing prefixes
    let cleanLocation = location;
    if (location) {
      cleanLocation = location
        .replace(/ZONE/gi, "")
        .replace(/RACK/gi, "")
        .replace(/BIN/gi, "")
        .replace(/-/g, " - ")
        .trim();
    }

    // 1️⃣ Insert into stock_in
    await db.promise().query(
      `INSERT INTO stock_in 
      (barcode, product_id, product_name, brand, sku, category, warehouse, quantity, unit, supplier, invoice, batch, expiry, location, remarks, created_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        barcode,
        productId,
        productName,
        brand || null,           // ✅ Brand fallback to null
        sku,
        category,
        warehouse || "N/A",      // ✅ Warehouse fallback to "N/A"
        quantity,
        unit,
        supplier,
        invoice,
        batch,
        expiry,
        cleanLocation,           // ✅ Cleaned location
        remarks,
        date
      ]
    );

    console.log("✅ Stock In saved with barcode:", barcode);
    console.log("✅ Inventory updated successfully");

    // ⭐ IMPORTANT: Send response back to frontend
    res.json({ 
      success: true,
      barcode,
      message: "Stock In added successfully" 
    });

  } catch (err) {
    console.error("❌ StockIn error:", err);
    res.status(500).json({ 
      success: false,
      error: err.message 
    });
  }
});

/* ===============================
   GET STOCK BY BARCODE
================================ */
router.get("/barcode/:barcode", async (req, res) => {
  const { barcode } = req.params;

  console.log("🔍 [DEBUG] Barcode param received:", barcode);
  console.log("🔍 [DEBUG] Barcode length:", barcode.length);

  try {
    const [rows] = await db.promise().query(
      `
      SELECT 
        si.*,
        IFNULL(si.warehouse, 'N/A') AS warehouse,
        sup.name AS supplier_name,
        b.name AS brand_name
      FROM stock_in si
      LEFT JOIN suppliers sup ON si.supplier = sup.id
      LEFT JOIN brands b ON si.brand = b.id
      WHERE si.barcode = ?
      `,
      [barcode]
    );

    console.log("🔍 [DEBUG] DB rows count:", rows.length);
    console.log("🔍 [DEBUG] DB rows:", rows);

    if (rows.length === 0) {
      console.log("❌ [DEBUG] No stock found for barcode:", barcode);
      return res.status(404).json({ 
        success: false,
        message: "Stock not found" 
      });
    }

    res.json(rows[0]);

  } catch (err) {
    console.error("❌ [DEBUG] Barcode fetch error:", err);
    res.status(500).json({ 
      success: false,
      error: err.message 
    });
  }
});

/* ===============================
   CLEAR ALL STOCK IN (For Testing)
================================ */
router.delete("/clear", async (req, res) => {
  try {
    await db.promise().query("DELETE FROM stock_in");
    await db.promise().query("ALTER TABLE stock_in AUTO_INCREMENT = 1");
    
    res.json({ 
      success: true,
      message: "All stock in records cleared" 
    });
  } catch (err) {
    console.error("Clear stock in error:", err);
    res.status(500).json({ 
      success: false,
      error: err.message 
    });
  }
});

export default router;