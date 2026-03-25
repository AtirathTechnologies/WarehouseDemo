import express from "express";
import { db } from "../db.js";

const router = express.Router();


// GET all suppliers
router.get("/", (req, res) => {

  db.query(
    "SELECT * FROM suppliers ORDER BY created_at DESC",
    (err, result) => {

      if (err) {
        console.error("MYSQL ERROR:", err);
        console.error("SQL MESSAGE:", err.sqlMessage);
        console.error("SQL:", err.sql);
        return res.status(500).json({ error: err.message });
      }

      res.json(result);
    }
  );

});


// ADD supplier
router.post("/", (req, res) => {

  const { name, email, phone, gst } = req.body;

  db.query(
    "INSERT INTO suppliers (name, email, phone, gst) VALUES (?,?,?,?)",
    [name, email, phone, gst],
    (err, result) => {

      if (err) {
        console.error("MYSQL ERROR:", err);
        console.error("SQL MESSAGE:", err.sqlMessage);
        console.error("SQL:", err.sql);
        return res.status(500).json({ error: err.message });
      }

      res.json({
        id: result.insertId,
        message: "Supplier created"
      });

    }
  );

});


// ===============================
// PURCHASE ORDERS
// ===============================

// GET all purchase orders
router.get("/purchase-orders", (req, res) => {
  const poQuery = `
    SELECT 
      id,
      supplier_id AS supplierId,
      supplier_name AS supplierName,
      subtotal,
      tax,
      total,
      status,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM purchase_orders
    ORDER BY created_at DESC
  `;

  db.query(poQuery, (err, orders) => {
    if (err) {
      console.error("MYSQL ERROR:", err);
      console.error("SQL MESSAGE:", err.sqlMessage);
      console.error("SQL:", poQuery);
      return res.status(500).json({ error: err.message });
    }

    if (orders.length === 0) return res.json([]);

    const poIds = orders.map(o => o.id);

    db.query(
      "SELECT * FROM purchase_order_items WHERE po_id IN (?)",
      [poIds],
      (err, items) => {
        if (err) {
          console.error("MYSQL ERROR:", err);
          console.error("SQL MESSAGE:", err.sqlMessage);
          console.error("SQL:", "SELECT * FROM purchase_order_items WHERE po_id IN (?)");
          return res.status(500).json({ error: err.message });
        }

        const result = orders.map(o => ({
          ...o,
          items: items.filter(i => i.po_id === o.id).map(item => ({
            id: item.id,
            po_id: item.po_id,
            product_id: item.product_id,
            product_name: item.product_name,
            quantity: item.quantity,
            unit_price: item.unit_price,
            amount: item.amount
          }))
        }));

        res.json(result);
      }
    );
  });
});


// CREATE purchase order - WITH STRICT ITEM VALIDATION
router.post("/purchase-orders", (req, res) => {
  const { supplierId, supplierName, items, subtotal, tax, total } = req.body;

  // 🔐 BASIC VALIDATION
  if (
    !supplierId ||
    !supplierName ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    return res.status(400).json({ error: "Invalid purchase order data" });
  }

  // 1️⃣ Insert PO - WITH STATUS COLUMN
  db.query(
    `
    INSERT INTO purchase_orders
    (supplier_id, supplier_name, subtotal, tax, total, status)
    VALUES (?, ?, ?, ?, ?, ?)
    `,
    [supplierId, supplierName, subtotal, tax, total, "sent"],
    (err, result) => {
      if (err) {
        console.error("PO INSERT ERROR:", err);
        console.error("SQL MESSAGE:", err.sqlMessage);
        return res.status(500).json({ error: err.sqlMessage });
      }

      const poId = result.insertId;

      // 2️⃣ STRICT ITEM VALIDATION - PREVENTS FUTURE FK CRASHES
      let itemValues;
      try {
        itemValues = items.map((i, idx) => {
          const productId = i.product_id || i.productId;
          
          // Check for missing product_id
          if (!productId) {
            throw new Error(`Item ${idx + 1} missing product_id`);
          }

          // Check quantity
          const quantity = parseFloat(i.quantity) || 0;
          if (quantity <= 0) {
            throw new Error(`Item ${idx + 1} invalid quantity (must be > 0)`);
          }

          // Check unit price
          const unitPrice = parseFloat(i.unit_price || i.unitPrice) || 0;
          if (unitPrice <= 0) {
            throw new Error(`Item ${idx + 1} invalid unit price (must be > 0)`);
          }

          // Calculate amount if not provided
          const amount = parseFloat(i.amount) || (quantity * unitPrice);

          // Log each item for debugging
          console.log(`✅ Item ${idx + 1} validated:`, {
            product_id: productId,
            product_name: i.product_name || i.productName,
            quantity,
            unit_price: unitPrice,
            amount
          });

          return [
            poId,
            Number(productId),
            i.product_name || i.productName || "",
            quantity,
            unitPrice,
            amount
          ];
        });
      } catch (validationError) {
        console.error("❌ Item validation failed:", validationError.message);
        return res.status(400).json({ error: validationError.message });
      }

      // 3️⃣ Insert items
      db.query(
        `
        INSERT INTO purchase_order_items
        (po_id, product_id, product_name, quantity, unit_price, amount)
        VALUES ?
        `,
        [itemValues],
        (err) => {
          if (err) {
            console.error("ITEM INSERT ERROR:", err);
            console.error("SQL MESSAGE:", err.sqlMessage);
            return res.status(500).json({ error: err.sqlMessage });
          }

          res.json({
            message: "Purchase Order created",
            poId,
          });
        }
      );
    }
  );
});


// ===============================
// MARK PO AS COMPLETED - FINAL FIX: stock COLUMN
// ===============================
router.put("/purchase-orders/:id/complete", (req, res) => {
  const poId = req.params.id;

  db.query(
    "SELECT status FROM purchase_orders WHERE id = ?",
    [poId],
    (err, rows) => {
      if (err) {
        console.error("Status check failed:", err);
        return res.status(500).json({ error: err.message });
      }

      if (rows.length === 0) {
        return res.status(404).json({ error: "PO not found" });
      }

      if (rows[0].status === "completed") {
        return res.status(400).json({ error: "PO already completed" });
      }

      // 🔐 CHECK ITEMS EXIST
      db.query(
        "SELECT COUNT(*) AS count FROM purchase_order_items WHERE po_id = ?",
        [poId],
        (err, countRows) => {
          if (err) {
            console.error("Items check failed:", err);
            return res.status(500).json({ error: err.message });
          }

          if (countRows[0].count === 0) {
            return res.status(400).json({
              error: "Cannot complete PO without items"
            });
          }

          // ✅ MARK COMPLETED
          db.query(
            `
            UPDATE purchase_orders
            SET status = 'completed', updated_at = NOW()
            WHERE id = ?
            `,
            [poId],
            (err) => {
              if (err) {
                console.error("Status update failed:", err);
                return res.status(500).json({ error: err.message });
              }

              // ✅ UPDATE STOCK - FINAL FIX: Using stock column
              db.query(
                `
                UPDATE products p
                JOIN purchase_order_items poi
                  ON p.id = poi.product_id
                SET p.stock = IFNULL(p.stock, 0) + poi.quantity
                WHERE poi.po_id = ?
                `,
                [poId],
                (err) => {
                  if (err) {
                    console.error("Stock update failed:", err);
                    return res.status(500).json({ error: err.message });
                  }

                  res.json({
                    message: "Purchase Order completed & stock updated",
                  });
                }
              );
            }
          );
        }
      );
    }
  );
});

export default router;