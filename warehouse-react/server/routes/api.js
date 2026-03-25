// server/routes/api.js
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import { db } from "../db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 🔥 FIRESTORE INIT
import admin from "firebase-admin";

// Load Firebase service account
let serviceAccount;
try {
  serviceAccount = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "../firebase-service-account.json"),
      "utf8"
    )
  );
} catch (error) {
  console.error("❌ Failed to load Firebase service account:", error.message);
  process.exit(1);
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const firestore = admin.firestore();

// 🔥 COMMON AUDIT FUNCTION (Firestore + MySQL)
async function logAudit({
  user,
  action,
  module,
  page,
  description
}) {
  const userName = user?.name || user?.email || user || "System";

  try {
    // ✅ 1. SAVE TO FIRESTORE
    await firestore.collection("auditLogs").add({
      user: userName,
      action,
      module,
      page,
      description,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // ✅ 2. SAVE TO MYSQL
    db.query(
      `INSERT INTO audit_logs 
       (user_id, user_name, action, module, page, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [user?.id || null, userName, action, module, page, description],
      (err) => {
        if (err) {
          console.error("❌ MySQL audit log error:", err.message);
        }
      }
    );
  } catch (err) {
    console.error("❌ Audit log failed:", err?.stack || err);
  }
}

export default function createApiRoutes(io) {

const router = express.Router();

// 🔥 SKU GENERATOR: WHA-RICE-001
async function generateProductSKU({ warehouse, category_id }) {
  return new Promise((resolve, reject) => {
    // 1️⃣ Get warehouse code
    db.query(
      "SELECT code FROM warehouses WHERE name = ? LIMIT 1",
      [warehouse],
      (err, warehouseResult) => {
        if (err) return reject(err);
        if (!warehouseResult.length) {
          return reject(new Error("Invalid warehouse"));
        }

        const warehouseCode = warehouseResult[0].code.toUpperCase();

        // 2️⃣ Get category name
        db.query(
          "SELECT name FROM categories WHERE id = ? LIMIT 1",
          [category_id],
          (err, categoryResult) => {
            if (err) return reject(err);
            if (!categoryResult.length) {
              return reject(new Error("Invalid category"));
            }

            const categoryCode = categoryResult[0].name
              .toUpperCase()
              .replace(/\s+/g, "");

            // 3️⃣ Get last SKU for this warehouse + category
            const skuPrefix = `${warehouseCode}-${categoryCode}-`;

            db.query(
              `SELECT sku 
               FROM products 
               WHERE sku LIKE ? 
               ORDER BY sku DESC 
               LIMIT 1`,
              [`${skuPrefix}%`],
              (err, skuResult) => {
                if (err) return reject(err);

                let nextNumber = 1;

                if (skuResult.length) {
                  const lastSku = skuResult[0].sku;
                  const lastNumber = parseInt(lastSku.split("-").pop(), 10);
                  if (!isNaN(lastNumber)) {
                    nextNumber = lastNumber + 1;
                  }
                }

                const paddedNumber = String(nextNumber).padStart(3, "0");
                resolve(`${skuPrefix}${paddedNumber}`);
              }
            );
          }
        );
      }
    );
  });
}

// ✅ HELPER FUNCTION TO CHECK WEBSITE INTEGRATION STATUS
function checkWebsiteIntegration(source, callback) {
  db.query(
    "SELECT setting_value FROM settings WHERE setting_key='websiteIntegration'",
    (err, result) => {
      if (err) {
        console.error("❌ Error checking website integration:", err);
        return callback(false);
      }

      if (result && result.length > 0) {
        try {
          const setting = JSON.parse(result[0].setting_value);

          // 🔥 KEY LOGIC
          const isEnabled = setting[source] === true;

          callback(isEnabled);
        } catch (e) {
          console.error("❌ Error parsing website integration setting:", e);
          callback(false);
        }
      } else {
        callback(false);
      }
    }
  );
}

// ======================
// INVENTORY (REALTIME) - PUBLIC API FOR WEBSITE
// ======================
router.get("/inventory", (req, res) => {
  const { search = "", warehouse = "all" } = req.query;

  let query = `
    SELECT
      p.id,
      p.sku,
      p.name,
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
      ) AS qty,
      MAX(si.expiry) AS expiry
    FROM products p
    LEFT JOIN stock_in si ON si.product_id = p.id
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
    GROUP BY p.id
    ORDER BY p.name ASC
  `;

  db.query(query, params, (err, results) => {
    if (err) {
      console.error("❌ Inventory fetch error:", err);
      return res.status(500).json({ error: err.message });
    }
    res.json(results);
  });
});

// ======================
// PRODUCTS (CLEAN VERSION - USES category_id & brand_id ONLY)
// ======================

// GET all products (for table view - with JOIN to get names)
// THIS IS FOR INTERNAL USE (Admin Panel) - No website integration check needed
router.get("/products", (req, res) => {
  const query = `
    SELECT 
      p.id,
      p.sku,
      p.name,
      c.name AS category,
      b.name AS brand,
      p.unit,
      p.warehouse,
      (
        IFNULL(
          (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
        )
        -
        IFNULL(
          (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
        )
      ) AS stock,
      p.minStock,
      p.status,
      p.created_at,
      p.updated_at
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN brands b ON p.brand_id = b.id
    ORDER BY p.created_at DESC
  `;

  db.query(query, (err, result) => {
    if (err) {
      console.error("❌ Error fetching products:", err);
      return res.status(500).json({ error: err.message });
    }
    res.json(result);
  });
});

// GET products for PUBLIC WEBSITE - WITH WEBSITE INTEGRATION CHECK
router.get("/products/public", (req, res) => {

  const source = req.query.source;

  if (!source) {
    console.log("❌ No source provided");
    return res.json([]);
  }

  checkWebsiteIntegration(source, (isEnabled) => {

    if (!isEnabled) {
      console.log(`⚠️ ${source} integration disabled`);
      return res.json([]);
    }

    const query = `
      SELECT 
        p.id,
        p.sku,
        p.name,
        c.name AS category,
        b.name AS brand,
        p.unit,
        p.warehouse,
        (
          IFNULL((SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0)
          -
          IFNULL((SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0)
        ) AS stock,
        p.minStock,
        p.status
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      WHERE p.status = 'Active'
      ORDER BY p.created_at DESC
    `;

    db.query(query, (err, result) => {
      if (err) {
        console.error("❌ Error fetching public products:", err);
        return res.status(500).json({ error: err.message });
      }
      res.json(result);
    });

  });

});

// GET low stock products
router.get("/products/low-stock", (req, res) => {
  const query = `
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

  db.query(query, (err, result) => {
    if (err) {
      console.error("❌ Low stock fetch error:", err);
      return res.status(500).json({ error: err.message });
    }
    res.json(result);
  });
});

// GET single product (for edit form - RETURN IDS)
router.get("/products/:id", (req, res) => {
  const { id } = req.params;

  const query = `
    SELECT 
      id,
      sku,
      name,
      category_id,
      brand_id,
      unit,
      stock,
      minStock,
      warehouse,
      description,
      status
    FROM products
    WHERE id = ?
  `;

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("❌ Error fetching product:", err);
      return res.status(500).json({ error: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(result[0]);
  });
});

// CREATE product - WITH UPPERCASE ENFORCEMENT
router.post("/products", async (req, res) => {
  const {
    name,
    category_id,
    brand_id,
    unit,
    stock,
    minStock,
    warehouse,
    description,
    status
  } = req.body;

  if (!name || !category_id || !brand_id || !warehouse) {
    return res.status(400).json({
      message: "Name, Category, Brand and Warehouse are required"
    });
  }

  try {
    // ✅ Convert name to UPPERCASE
    const nameUpper = name.trim().toUpperCase();

    // ✅ Convert warehouse to UPPERCASE (optional but recommended)
    const warehouseUpper = warehouse.toUpperCase();

    // ✅ Generate ERP-style SKU
    const sku = await generateProductSKU({ warehouse: warehouseUpper, category_id });

    const query = `
      INSERT INTO products
      (sku, name, category_id, brand_id, unit, stock, minStock,
       warehouse, description, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;

    const values = [
      sku,
      nameUpper,                // ✅ UPPERCASE name
      category_id,
      brand_id,
      unit || "kg",
      stock || 0,
      minStock || 0,
      warehouseUpper,           // ✅ UPPERCASE warehouse
      description || null,
      status || "Active"
    ];

    db.query(query, values, (err, result) => {
      if (err) {
        console.error("❌ Product insert error:", err);
        return res.status(500).json({ error: err.message });
      }

      // 🔥 Notify all connected clients that products have been updated
      io.emit("productUpdated");

      res.status(201).json({
        id: result.insertId,
        sku,
        message: "Product created successfully"
      });
    });
  } catch (err) {
    console.error("❌ SKU generation failed:", err);
    res.status(500).json({ message: err.message });
  }
});

// UPDATE product (AUTO SKU UPDATE IF NEEDED) - WITH UPPERCASE ENFORCEMENT
router.put("/products/:id", async (req, res) => {
  const { id } = req.params;

  const {
    name,
    category_id,
    brand_id,
    unit,
    stock,
    minStock,
    warehouse,
    description,
    status
  } = req.body;

  try {
    // ✅ Convert name to UPPERCASE
    const nameUpper = name.trim().toUpperCase();

    // ✅ Convert warehouse to UPPERCASE
    const warehouseUpper = warehouse.toUpperCase();

    // 1️⃣ Fetch existing product
    db.query(
      "SELECT sku, category_id, warehouse FROM products WHERE id = ?",
      [id],
      async (err, result) => {
        if (err) {
          console.error("❌ Fetch product error:", err);
          return res.status(500).json({ error: err.message });
        }

        if (result.length === 0) {
          return res.status(404).json({ message: "Product not found" });
        }

        const existing = result[0];
        let newSku = existing.sku;

        // 2️⃣ Check if category OR warehouse changed
        const categoryChanged =
          Number(existing.category_id) !== Number(category_id);
        const warehouseChanged =
          existing.warehouse !== warehouseUpper;

        // 3️⃣ Regenerate SKU only if needed
        if (categoryChanged || warehouseChanged) {
          newSku = await generateProductSKU({
            warehouse: warehouseUpper,
            category_id
          });
        }

        // 4️⃣ Update product
        const updateQuery = `
          UPDATE products
          SET
            sku = ?,
            name = ?,
            category_id = ?,
            brand_id = ?,
            unit = ?,
            stock = ?,
            minStock = ?,
            warehouse = ?,
            description = ?,
            status = ?,
            updated_at = NOW()
          WHERE id = ?
        `;

        const values = [
          newSku,
          nameUpper,            // ✅ UPPERCASE name
          category_id,
          brand_id,
          unit,
          stock,
          minStock,
          warehouseUpper,       // ✅ UPPERCASE warehouse
          description || null,
          status,
          id
        ];

        db.query(updateQuery, values, async (err, updateResult) => {
          if (err) {
            console.error("❌ Update error:", err);
            return res.status(500).json({ error: err.message });
          }

          // 🔥 Notify all connected clients that products have been updated
          io.emit("productUpdated");

          // ✅ Audit log
          await logAudit({
            user: req.user || "System",
            action: "UPDATE",
            module: "INVENTORY",
            page: "Products",
            description: `Updated product "${nameUpper}" (SKU: ${newSku})`
          });

          res.json({
            message: "Product updated successfully",
            sku: newSku
          });
        });
      }
    );
  } catch (error) {
    console.error("❌ SKU update logic failed:", error);
    res.status(500).json({ message: error.message });
  }
});

// DELETE product (block if referenced)
router.delete("/products/:id", (req, res) => {
  const { id } = req.params;

  // First get product name for audit
  db.query("SELECT name FROM products WHERE id = ?", [id], (err, productResult) => {
    if (err) {
      console.error('❌ Error fetching product:', err);
      return res.status(500).json({ error: err.message });
    }

    const productName = productResult?.[0]?.name || `ID ${id}`;

    db.query("DELETE FROM products WHERE id = ?", [id], (err, result) => {
      if (err) {
        // MySQL foreign key constraint error
        if (err.code === "ER_ROW_IS_REFERENCED_2" || err.code === "ER_ROW_IS_REFERENCED") {
          return res.status(409).json({
            message: "This product cannot be deleted because it has stock-in or stock-out records."
          });
        }
        console.error("❌ Delete error:", err);
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Product not found" });
      }

      // 🔥 Notify all connected clients that products have been updated
      io.emit("productUpdated");

      // AUDIT: Product deleted
      logAudit({
        user: req.user || "System",
        action: "DELETE",
        module: "INVENTORY",
        page: "Products",
        description: `Deleted product "${productName}"`
      }).catch(() => { });

      res.json({ message: "Product deleted successfully" });
    });
  });
});

// GET products by category - PUBLIC API WITH WEBSITE INTEGRATION CHECK
router.get("/products/category/:categoryId", (req, res) => {
  const { categoryId } = req.params;
  const source = req.query.source; // ✅ ADD THIS

  checkWebsiteIntegration(source, (isEnabled) => { // ✅ FIX
    if (!isEnabled) {
      console.log("⚠️ Website integration is disabled - returning empty product list");
      return res.json([]);
    }

    db.query(
      `SELECT 
         p.*,
         (
           IFNULL(
             (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
           )
           -
           IFNULL(
             (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
           )
         ) AS current_stock
       FROM products p 
       WHERE category_id = ? AND p.status = 'Active'
       ORDER BY name`,
      [categoryId],
      (err, result) => {
        if (err) {
          console.error('❌ Error fetching products by category:', err);
          return res.status(500).json({ error: err.message });
        }
        res.json(result);
      }
    );
  });
});

// GET products by brand - PUBLIC API WITH WEBSITE INTEGRATION CHECK
router.get("/products/brand/:brandId", (req, res) => {
  const { brandId } = req.params;

  // ✅ Check if website integration is enabled
  checkWebsiteIntegration((isEnabled) => {
    if (!isEnabled) {
      console.log("⚠️ Website integration is disabled - returning empty product list");
      return res.json([]);
    }

    db.query(
      `SELECT 
         p.*,
         (
           IFNULL(
             (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
           )
           -
           IFNULL(
             (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
           )
         ) AS current_stock
       FROM products p 
       WHERE brand_id = ? AND p.status = 'Active'
       ORDER BY name`,
      [brandId],
      (err, result) => {
        if (err) {
          console.error('❌ Error fetching products by brand:', err);
          return res.status(500).json({ error: err.message });
        }
        res.json(result);
      }
    );
  });
});

// SEARCH products - PUBLIC API WITH WEBSITE INTEGRATION CHECK
router.get("/products/search/:term", (req, res) => {
  const { term } = req.params;
  const searchTerm = `%${term}%`;

  // ✅ Check if website integration is enabled
  checkWebsiteIntegration((isEnabled) => {
    if (!isEnabled) {
      console.log("⚠️ Website integration is disabled - returning empty product list");
      return res.json([]);
    }

    db.query(
      `SELECT 
         p.*,
         (
           IFNULL(
             (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
           )
           -
           IFNULL(
             (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
           )
         ) AS current_stock
       FROM products p 
       WHERE (p.name LIKE ? OR p.sku LIKE ?) AND p.status = 'Active'
       ORDER BY p.name`,
      [searchTerm, searchTerm],
      (err, result) => {
        if (err) {
          console.error('❌ Error searching products:', err);
          return res.status(500).json({ error: err.message });
        }
        res.json(result);
      }
    );
  });
});

// CHECK if SKU exists
router.get("/products/check-sku/:sku", (req, res) => {
  const { sku } = req.params;

  db.query(
    "SELECT id FROM products WHERE sku = ?",
    [sku],
    (err, result) => {
      if (err) {
        console.error('❌ Error checking SKU:', err);
        return res.status(500).json({ error: err.message });
      }
      res.json({ exists: result.length > 0 });
    }
  );
});

// UPDATE product stock only
router.patch("/products/:id/stock", (req, res) => {
  const { id } = req.params;
  const { stock } = req.body;

  // First get product name for audit
  db.query("SELECT name FROM products WHERE id = ?", [id], (err, productResult) => {
    const productName = productResult?.[0]?.name || `ID ${id}`;

    db.query(
      "UPDATE products SET stock = ?, updated_at = NOW() WHERE id = ?",
      [stock, id],
      (err, result) => {
        if (err) {
          console.error('❌ Error updating stock:', err);
          return res.status(500).json({ error: err.message });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({ message: "Product not found" });
        }

        // 🔥 Notify all connected clients that products have been updated
        io.emit("productUpdated");

        // AUDIT: Stock updated
        logAudit({
          user: req.user || "System",
          action: "UPDATE_STOCK",
          module: "INVENTORY",
          page: "Products",
          description: `Updated stock for "${productName}" to ${stock}`
        }).catch(() => { });

        res.json({ message: "Stock updated successfully" });
      }
    );
  });
});

// BULK import products - WITH UPPERCASE ENFORCEMENT
router.post("/products/bulk", (req, res) => {
  const { products } = req.body;

  if (!Array.isArray(products) || products.length === 0) {
    return res.status(400).json({ message: "Products array is required" });
  }

  let successCount = 0;
  let errors = [];

  const insertPromises = products.map(product => {
    return new Promise((resolve) => {
      // ✅ Convert name to UPPERCASE
      const nameUpper = product.name?.trim().toUpperCase() || '';

      const query = `
        INSERT INTO products 
        (sku, name, category_id, brand_id, unit, stock, minStock, warehouse, description, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;

      const values = [
        product.sku || `SKU-${Date.now()}-${Math.random()}`,
        nameUpper,                    // ✅ UPPERCASE name
        product.category_id || null,
        product.brand_id || null,
        product.unit || 'kg',
        product.stock || 0,
        product.minStock || 10,
        product.warehouse?.toUpperCase() || 'MAIN WAREHOUSE',  // ✅ UPPERCASE warehouse
        product.description || '',
        product.status || 'Active'
      ];

      db.query(query, values, (err) => {
        if (err) {
          errors.push({ product: product.name, error: err.message });
        } else {
          successCount++;
        }
        resolve();
      });
    });
  });

  Promise.all(insertPromises).then(async () => {
    // 🔥 Notify all connected clients that products have been updated
    io.emit("productUpdated");

    // AUDIT: Bulk import
    await logAudit({
      user: req.user || "System",
      action: "BULK_IMPORT",
      module: "INVENTORY",
      page: "Products",
      description: `Bulk imported ${successCount} products (${errors.length} failed)`
    });

    res.json({
      message: `Bulk import completed: ${successCount} successful, ${errors.length} failed`,
      errors: errors
    });
  });
});

// ======================
// CATEGORIES - WITH UPPERCASE ENFORCEMENT
// ======================

// GET all categories
router.get("/categories", (req, res) => {
  db.query("SELECT * FROM categories ORDER BY name", (err, result) => {
    if (err) {
      console.error('❌ Error fetching categories:', err);
      return res.status(500).json({ error: err.message });
    }
    res.json(result);
  });
});

// GET single category by ID
router.get("/categories/:id", (req, res) => {
  const { id } = req.params;

  db.query("SELECT * FROM categories WHERE id = ?", [id], (err, result) => {
    if (err) {
      console.error('❌ Error fetching category:', err);
      return res.status(500).json({ error: err.message });
    }
    if (result.length === 0) {
      return res.status(404).json({ message: "Category not found" });
    }
    res.json(result[0]);
  });
});

// CREATE new category - WITH UPPERCASE ENFORCEMENT
router.post("/categories", (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ message: "Category name is required" });
  }

  // ✅ Convert name to UPPERCASE
  const nameUpper = name.trim().toUpperCase();

  db.query(
    "INSERT INTO categories (name, created_at, updated_at) VALUES (?, NOW(), NOW())",
    [nameUpper],  // ✅ UPPERCASE name
    async (err, result) => {
      if (err) {
        console.error('❌ Error creating category:', err);
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({ message: "Category already exists" });
        }
        return res.status(500).json({ error: err.message });
      }

      // 🔥 Notify all connected clients that categories have been updated
      io.emit("categoryUpdated");

      // AUDIT: Category created
      await logAudit({
        user: req.user || "System",
        action: "CREATE",
        module: "INVENTORY",
        page: "Categories",
        description: `Added category "${nameUpper}"`
      });

      res.status(201).json({
        id: result.insertId,
        name: nameUpper,
        message: "Category created successfully"
      });
    }
  );
});

// UPDATE category - WITH UPPERCASE ENFORCEMENT
router.put("/categories/:id", (req, res) => {
  const { id } = req.params;
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ message: "Category name is required" });
  }

  // ✅ Convert name to UPPERCASE
  const nameUpper = name.trim().toUpperCase();

  db.query(
    "UPDATE categories SET name = ?, updated_at = NOW() WHERE id = ?",
    [nameUpper, id],  // ✅ UPPERCASE name
    async (err, result) => {
      if (err) {
        console.error('❌ Error updating category:', err);
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({ message: "Category name already exists" });
        }
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Category not found" });
      }

      // 🔥 Notify all connected clients that categories have been updated
      io.emit("categoryUpdated");

      // AUDIT: Category updated
      await logAudit({
        user: req.user || "System",
        action: "UPDATE",
        module: "INVENTORY",
        page: "Categories",
        description: `Updated category to "${nameUpper}"`
      });

      res.json({ message: "Category updated successfully" });
    }
  );
});

// DELETE category with FK error handling
router.delete("/categories/:id", (req, res) => {
  const { id } = req.params;

  // First get category name for audit
  db.query("SELECT name FROM categories WHERE id = ?", [id], async (err, categoryResult) => {
    if (err) {
      console.error('❌ Error fetching category:', err);
      return res.status(500).json({ error: err.message });
    }

    const categoryName = categoryResult?.[0]?.name || `ID ${id}`;

    // Check if category is used by any products
    db.query(
      "SELECT COUNT(*) as count FROM products WHERE category_id = ?",
      [id],
      (err, result) => {
        if (err) {
          console.error('❌ Error checking category usage:', err);
          return res.status(500).json({ error: err.message });
        }

        if (result[0].count > 0) {
          return res.status(409).json({
            message: "Cannot delete category because it is used by products. Update those products first."
          });
        }

        // If not used, delete the category
        db.query("DELETE FROM categories WHERE id = ?", [id], async (err, result) => {
          if (err) {
            if (err.code === "ER_ROW_IS_REFERENCED_2") {
              return res.status(409).json({
                message: "This category is referenced and cannot be deleted"
              });
            }
            console.error('❌ Error deleting category:', err);
            return res.status(500).json({ error: err.message });
          }

          if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Category not found" });
          }

          // 🔥 Notify all connected clients that categories have been updated
          io.emit("categoryUpdated");

          // AUDIT: Category deleted
          await logAudit({
            user: req.user || "System",
            action: "DELETE",
            module: "INVENTORY",
            page: "Categories",
            description: `Deleted category "${categoryName}"`
          });

          res.json({ message: "Category deleted successfully" });
        });
      }
    );
  });
});

// ======================
// BRANDS - WITH UPPERCASE ENFORCEMENT
// ======================

// GET all brands
router.get("/brands", (req, res) => {
  db.query("SELECT * FROM brands ORDER BY name", (err, result) => {
    if (err) {
      console.error('❌ Error fetching brands:', err);
      return res.status(500).json({ error: err.message });
    }
    res.json(result);
  });
});

// GET single brand by ID
router.get("/brands/:id", (req, res) => {
  const { id } = req.params;

  db.query("SELECT * FROM brands WHERE id = ?", [id], (err, result) => {
    if (err) {
      console.error('❌ Error fetching brand:', err);
      return res.status(500).json({ error: err.message });
    }
    if (result.length === 0) {
      return res.status(404).json({ message: "Brand not found" });
    }
    res.json(result[0]);
  });
});

// CREATE new brand - WITH UPPERCASE ENFORCEMENT
router.post("/brands", (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ message: "Brand name is required" });
  }

  // ✅ Convert name to UPPERCASE
  const nameUpper = name.trim().toUpperCase();

  db.query(
    "INSERT INTO brands (name, created_at, updated_at) VALUES (?, NOW(), NOW())",
    [nameUpper],  // ✅ UPPERCASE name
    async (err, result) => {
      if (err) {
        console.error('❌ Error creating brand:', err);
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({ message: "Brand already exists" });
        }
        return res.status(500).json({ error: err.message });
      }

      // 🔥 Notify all connected clients that brands have been updated
      io.emit("brandUpdated");

      // AUDIT: Brand created
      await logAudit({
        user: req.user || "System",
        action: "CREATE",
        module: "INVENTORY",
        page: "Brands",
        description: `Added brand "${nameUpper}"`
      });

      res.status(201).json({
        id: result.insertId,
        name: nameUpper,
        message: "Brand created successfully"
      });
    }
  );
});

// UPDATE brand - WITH UPPERCASE ENFORCEMENT
router.put("/brands/:id", (req, res) => {
  const { id } = req.params;
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ message: "Brand name is required" });
  }

  // ✅ Convert name to UPPERCASE
  const nameUpper = name.trim().toUpperCase();

  db.query(
    "UPDATE brands SET name = ?, updated_at = NOW() WHERE id = ?",
    [nameUpper, id],  // ✅ UPPERCASE name
    async (err, result) => {
      if (err) {
        console.error('❌ Error updating brand:', err);
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({ message: "Brand name already exists" });
        }
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Brand not found" });
      }

      // 🔥 Notify all connected clients that brands have been updated
      io.emit("brandUpdated");

      // AUDIT: Brand updated
      await logAudit({
        user: req.user || "System",
        action: "UPDATE",
        module: "INVENTORY",
        page: "Brands",
        description: `Updated brand to "${nameUpper}"`
      });

      res.json({ message: "Brand updated successfully" });
    }
  );
});

// DELETE brand with FK error handling
router.delete("/brands/:id", (req, res) => {
  const { id } = req.params;

  // First get brand name for audit
  db.query("SELECT name FROM brands WHERE id = ?", [id], async (err, brandResult) => {
    if (err) {
      console.error('❌ Error fetching brand:', err);
      return res.status(500).json({ error: err.message });
    }

    const brandName = brandResult?.[0]?.name || `ID ${id}`;

    // Check if brand is used by any products
    db.query(
      "SELECT COUNT(*) as count FROM products WHERE brand_id = ?",
      [id],
      (err, result) => {
        if (err) {
          console.error('❌ Error checking brand usage:', err);
          return res.status(500).json({ error: err.message });
        }

        if (result[0].count > 0) {
          return res.status(409).json({
            message: "Cannot delete brand because it is used by products. Update those products first."
          });
        }

        // If not used, delete the brand
        db.query("DELETE FROM brands WHERE id = ?", [id], async (err, result) => {
          if (err) {
            if (err.code === "ER_ROW_IS_REFERENCED_2") {
              return res.status(409).json({
                message: "This brand is referenced and cannot be deleted"
              });
            }
            console.error('❌ Error deleting brand:', err);
            return res.status(500).json({ error: err.message });
          }

          if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Brand not found" });
          }

          // 🔥 Notify all connected clients that brands have been updated
          io.emit("brandUpdated");

          // AUDIT: Brand deleted
          await logAudit({
            user: req.user || "System",
            action: "DELETE",
            module: "INVENTORY",
            page: "Brands",
            description: `Deleted brand "${brandName}"`
          });

          res.json({ message: "Brand deleted successfully" });
        });
      }
    );
  });
});

// ======================
// WAREHOUSES - WITH UPPERCASE ENFORCEMENT
// ======================

// GET all warehouses
router.get("/warehouses", (req, res) => {
  db.query(
    "SELECT * FROM warehouses ORDER BY name",
    (err, result) => {
      if (err) {
        console.error("❌ Warehouses fetch error:", err);
        return res.status(500).json({ error: err.message });
      }

      const formatted = result.map(w => ({
        id: w.id,
        name: w.name,
        code: w.code,
        location: w.location,
        zones: w.zones || 3,
        racksPerZone: w.racks_per_zone || 4,
        bins: w.bins || 0,
        rackStatuses: w.rack_statuses
          ? JSON.parse(w.rack_statuses)
          : {},
        createdAt: w.created_at,
        updatedAt: w.updated_at
      }));

      res.json(formatted);
    }
  );
});

// GET single warehouse by ID
router.get("/warehouses/:id", (req, res) => {
  const { id } = req.params;

  db.query(
    "SELECT * FROM warehouses WHERE id = ?",
    [id],
    (err, result) => {
      if (err) {
        console.error("❌ Warehouse fetch error:", err);
        return res.status(500).json({ error: err.message });
      }

      if (result.length === 0) {
        return res.status(404).json({ message: "Warehouse not found" });
      }

      const w = result[0];
      const formatted = {
        id: w.id,
        name: w.name,
        code: w.code,
        location: w.location,
        zones: w.zones || 3,
        racksPerZone: w.racks_per_zone || 4,
        bins: w.bins || 0,
        rackStatuses: w.rack_statuses
          ? JSON.parse(w.rack_statuses)
          : {},
        createdAt: w.created_at,
        updatedAt: w.updated_at
      };

      res.json(formatted);
    }
  );
});

// CREATE warehouse - WITH UPPERCASE ENFORCEMENT
router.post("/warehouses", async (req, res) => {
  const {
    name,
    code,
    location,
    zones,
    racksPerZone,
    bins,
    rackStatuses
  } = req.body;

  if (!name || !location || !code) {
    return res.status(400).json({ message: "Name, code, and location are required" });
  }

  if (!/^[A-Z]{3}$/.test(code)) {
    return res.status(400).json({
      message: "Warehouse code must be exactly 3 uppercase letters"
    });
  }

  // ✅ Convert name to UPPERCASE
  const nameUpper = name.trim().toUpperCase();

  // Check for duplicate name
  db.query(
    "SELECT id FROM warehouses WHERE name = ?",
    [nameUpper],
    async (err, existing) => {
      if (err) {
        console.error("❌ Duplicate check error:", err);
        return res.status(500).json({ error: err.message });
      }

      if (existing.length > 0) {
        return res.status(409).json({ message: "Warehouse with this name already exists" });
      }

      // Check for duplicate code
      db.query(
        "SELECT id FROM warehouses WHERE code = ?",
        [code],
        async (err, codeExisting) => {
          if (err) {
            console.error("❌ Code duplicate check error:", err);
            return res.status(500).json({ error: err.message });
          }

          if (codeExisting.length > 0) {
            return res.status(409).json({ message: "Warehouse with this code already exists" });
          }

          const query = `
            INSERT INTO warehouses
(name, location, zones, racks_per_zone, bins, rack_statuses, code, created_at, updated_at)
VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
          `;

          const values = [
            nameUpper,  // ✅ UPPERCASE name
            location,
            zones || 3,
            racksPerZone || 4,
            bins || 0,
            JSON.stringify(rackStatuses || {}),
            code
          ];

          db.query(query, values, async (err, result) => {
            if (err) {
              console.error("❌ Warehouse insert error:", err);
              return res.status(500).json({ error: err.message });
            }

            // 🔥 Notify all connected clients that warehouses have been updated
            io.emit("warehouseUpdated");

            await logAudit({
              user: req.user || "System",
              action: "CREATE",
              module: "WAREHOUSE",
              page: "Warehouses",
              description: `Created warehouse "${nameUpper}" (Code: ${code}) at ${location}`
            });

            res.status(201).json({
              id: result.insertId,
              name: nameUpper,
              code,
              location,
              message: "Warehouse created successfully"
            });
          });
        }
      );
    }
  );
});

// UPDATE warehouse - WITH UPPERCASE ENFORCEMENT
router.put("/warehouses/:id", async (req, res) => {
  const { id } = req.params;
  const {
    name,
    code,
    location,
    zones,
    racksPerZone,
    bins,
    rackStatuses
  } = req.body;

  if (!name || !location || !code) {
    return res.status(400).json({ message: "Name, code, and location are required" });
  }

  if (!/^[A-Z]{3}$/.test(code)) {
    return res.status(400).json({
      message: "Warehouse code must be exactly 3 uppercase letters"
    });
  }

  // ✅ Convert name to UPPERCASE
  const nameUpper = name.trim().toUpperCase();

  // Check for duplicate name (excluding current)
  db.query(
    "SELECT id FROM warehouses WHERE name = ? AND id != ?",
    [nameUpper, id],
    async (err, existing) => {
      if (err) {
        console.error("❌ Duplicate check error:", err);
        return res.status(500).json({ error: err.message });
      }

      if (existing.length > 0) {
        return res.status(409).json({ message: "Warehouse with this name already exists" });
      }

      // Check for duplicate code (excluding current)
      db.query(
        "SELECT id FROM warehouses WHERE code = ? AND id != ?",
        [code, id],
        async (err, codeExisting) => {
          if (err) {
            console.error("❌ Code duplicate check error:", err);
            return res.status(500).json({ error: err.message });
          }

          if (codeExisting.length > 0) {
            return res.status(409).json({ message: "Warehouse with this code already exists" });
          }

          const query = `
            UPDATE warehouses
            SET name = ?, code = ?, location = ?, zones = ?, 
                racks_per_zone = ?, bins = ?, rack_statuses = ?, updated_at = NOW()
            WHERE id = ?
          `;

          const values = [
            nameUpper,  // ✅ UPPERCASE name
            code,
            location,
            zones || 3,
            racksPerZone || 4,
            bins || 0,
            JSON.stringify(rackStatuses || {}),
            id
          ];

          db.query(query, values, async (err, result) => {
            if (err) {
              console.error("❌ Warehouse update error:", err);
              return res.status(500).json({ error: err.message });
            }

            if (result.affectedRows === 0) {
              return res.status(404).json({ message: "Warehouse not found" });
            }

            // 🔥 Notify all connected clients that warehouses have been updated
            io.emit("warehouseUpdated");

            await logAudit({
              user: req.user || "System",
              action: "UPDATE",
              module: "WAREHOUSE",
              page: "Warehouses",
              description: `Updated warehouse "${nameUpper}" (Code: ${code})`
            });

            res.json({
              message: "Warehouse updated successfully",
              id: parseInt(id)
            });
          });
        }
      );
    }
  );
});

// DELETE warehouse with FK error handling
router.delete("/warehouses/:id", async (req, res) => {
  const { id } = req.params;

  // Check if warehouse is used by any products
  db.query(
    "SELECT COUNT(*) as count FROM products WHERE warehouse = (SELECT name FROM warehouses WHERE id = ?)",
    [id],
    async (err, usageResult) => {
      if (err) {
        console.error("❌ Warehouse usage check error:", err);
        return res.status(500).json({ error: err.message });
      }

      if (usageResult[0].count > 0) {
        return res.status(409).json({
          message: "Cannot delete warehouse because it is used by products. Update those products first."
        });
      }

      // Get warehouse name for audit
      db.query(
        "SELECT name FROM warehouses WHERE id = ?",
        [id],
        async (err, warehouseResult) => {
          if (err) {
            console.error("❌ Error fetching warehouse:", err);
            return res.status(500).json({ error: err.message });
          }

          const warehouseName = warehouseResult?.[0]?.name || `ID ${id}`;

          // Delete the warehouse
          db.query(
            "DELETE FROM warehouses WHERE id = ?",
            [id],
            async (err, result) => {
              if (err) {
                if (err.code === "ER_ROW_IS_REFERENCED_2") {
                  return res.status(409).json({
                    message: "This warehouse is referenced and cannot be deleted"
                  });
                }
                console.error("❌ Warehouse delete error:", err);
                return res.status(500).json({ error: err.message });
              }

              if (result.affectedRows === 0) {
                return res.status(404).json({ message: "Warehouse not found" });
              }

              // 🔥 Notify all connected clients that warehouses have been updated
              io.emit("warehouseUpdated");

              await logAudit({
                user: req.user || "System",
                action: "DELETE",
                module: "WAREHOUSE",
                page: "Warehouses",
                description: `Deleted warehouse "${warehouseName}"`
              });

              res.json({
                message: "Warehouse deleted successfully",
                id: parseInt(id)
              });
            }
          );
        }
      );
    }
  );
});

// ======================
// REPORTS
// ======================

// GET low stock report
router.get("/reports/low-stock", (req, res) => {
  db.query(
    `SELECT
      p.id,
      p.sku,
      p.name,
      b.name AS brand,
      p.warehouse,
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
    ORDER BY available ASC`,
    (err, result) => {
      if (err) {
        console.error('❌ Error generating low stock report:', err);
        return res.status(500).json({ error: err.message });
      }

      // AUDIT: View report (non-blocking)
      logAudit({
        user: req.user || "System",
        action: "VIEW",
        module: "REPORTS",
        page: "Low Stock Report",
        description: "Viewed low stock report"
      }).catch(() => { });

      res.json(result);
    }
  );
});

// GET stock value report
router.get("/reports/stock-value", (req, res) => {
  db.query(
    `SELECT 
       COUNT(*) as total_products,
       SUM(
         (
           IFNULL(
             (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
           )
           -
           IFNULL(
             (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
           )
         )
       ) as total_items,
       SUM(
         (
           IFNULL(
             (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
           )
           -
           IFNULL(
             (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
           )
         ) * 10
       ) as estimated_value 
     FROM products p
     WHERE p.status = 'Active'`,
    (err, result) => {
      if (err) {
        console.error('❌ Error generating stock value report:', err);
        return res.status(500).json({ error: err.message });
      }

      // AUDIT: View report (non-blocking)
      logAudit({
        user: req.user || "System",
        action: "VIEW",
        module: "REPORTS",
        page: "Stock Value Report",
        description: "Viewed stock value report"
      }).catch(() => { });

      res.json(result[0]);
    }
  );
});

// GET category summary
router.get("/reports/category-summary", (req, res) => {
  db.query(
    `SELECT 
       c.name AS category,
       COUNT(p.id) as product_count,
       SUM(
         (
           IFNULL(
             (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
           )
           -
           IFNULL(
             (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
           )
         )
       ) as total_stock
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.status = 'Active'
     GROUP BY c.id, c.name
     ORDER BY c.name`,
    (err, result) => {
      if (err) {
        console.error('❌ Error generating category summary:', err);
        return res.status(500).json({ error: err.message });
      }

      // AUDIT: View report (non-blocking)
      logAudit({
        user: req.user || "System",
        action: "VIEW",
        module: "REPORTS",
        page: "Category Summary",
        description: "Viewed category summary report"
      }).catch(() => { });

      res.json(result);
    }
  );
});

// GET brand summary
router.get("/reports/brand-summary", (req, res) => {
  db.query(
    `SELECT 
       b.name AS brand,
       COUNT(p.id) as product_count,
       SUM(
         (
           IFNULL(
             (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
           )
           -
           IFNULL(
             (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
           )
         )
       ) as total_stock
     FROM brands b
     LEFT JOIN products p ON p.brand_id = b.id AND p.status = 'Active'
     GROUP BY b.id, b.name
     ORDER BY b.name`,
    (err, result) => {
      if (err) {
        console.error('❌ Error generating brand summary:', err);
        return res.status(500).json({ error: err.message });
      }

      // AUDIT: View report (non-blocking)
      logAudit({
        user: req.user || "System",
        action: "VIEW",
        module: "REPORTS",
        page: "Brand Summary",
        description: "Viewed brand summary report"
      }).catch(() => { });

      res.json(result);
    }
  );
});

// GET warehouse summary
router.get("/reports/warehouse-summary", (req, res) => {
  db.query(
    `SELECT 
       warehouse,
       COUNT(*) as product_count,
       SUM(
         (
           IFNULL(
             (SELECT SUM(quantity) FROM stock_in WHERE product_id = p.id), 0
           )
           -
           IFNULL(
             (SELECT SUM(quantity) FROM stock_out WHERE product_id = p.id), 0
           )
         )
       ) as total_items
     FROM products p
     WHERE p.status = 'Active'
     GROUP BY warehouse 
     ORDER BY warehouse`,
    (err, result) => {
      if (err) {
        console.error('❌ Error generating warehouse summary:', err);
        return res.status(500).json({ error: err.message });
      }

      // AUDIT: View report (non-blocking)
      logAudit({
        user: req.user || "System",
        action: "VIEW",
        module: "REPORTS",
        page: "Warehouse Summary",
        description: "Viewed warehouse summary report"
      }).catch(() => { });

      res.json(result);
    }
  );
});

// ======================
// STOCK IN
// ======================

function generateBarcode() {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(100 + Math.random() * 900);
  return `STK-${timestamp}${random}`;
}

// GET all stock-in entries
router.get("/stock-in", (req, res) => {
  const query = `
    SELECT 
      si.*,
      p.name as product_name,
      p.sku,
      c.name as category,
      p.unit
    FROM stock_in si
    LEFT JOIN products p ON si.product_id = p.id
    LEFT JOIN categories c ON p.category_id = c.id
    ORDER BY si.created_at DESC
  `;

  db.query(query, (err, result) => {
    if (err) {
      console.error("❌ Error fetching stock in:", err);
      return res.status(500).json({ error: err.message });
    }

    const formatted = result.map(row => ({
      id: row.id,
      barcode: row.barcode,
      productId: row.product_id,
      productName: row.product_name,
      sku: row.sku,
      category: row.category,
      warehouse: row.warehouse,
      quantity: row.quantity,
      unit: row.unit,
      supplier: row.supplier,
      invoice: row.invoice,
      batch: row.batch,
      expiry: row.expiry,
      location: row.location,
      remarks: row.remarks,
      date: row.created_at ? new Date(row.created_at).toISOString().split('T')[0] : null
    }));

    res.json(formatted);
  });
});

// GET single stock-in entry by ID
router.get("/stock-in/:id", (req, res) => {
  const { id } = req.params;

  const query = `
    SELECT 
      si.*,
      p.name as product_name,
      p.sku,
      c.name as category,
      p.unit
    FROM stock_in si
    LEFT JOIN products p ON si.product_id = p.id
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE si.id = ?
  `;

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("❌ Error fetching stock in entry:", err);
      return res.status(500).json({ error: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ message: "Stock in entry not found" });
    }

    const row = result[0];
    const formatted = {
      id: row.id,
      barcode: row.barcode,
      productId: row.product_id,
      productName: row.product_name,
      sku: row.sku,
      category: row.category,
      warehouse: row.warehouse,
      quantity: row.quantity,
      unit: row.unit,
      supplier: row.supplier,
      invoice: row.invoice,
      batch: row.batch,
      expiry: row.expiry,
      location: row.location,
      remarks: row.remarks,
      date: row.created_at ? new Date(row.created_at).toISOString().split('T')[0] : null
    };

    res.json(formatted);
  });
});

// CREATE new stock-in entry
router.post("/stock-in", async (req, res) => {
  const {
    productId,
    productName,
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
    remarks
  } = req.body;

  if (!productId || !warehouse || !quantity || !invoice || !supplier) {
    return res.status(400).json({
      message: "Product ID, warehouse, quantity, invoice, and supplier are required"
    });
  }

  const barcode = generateBarcode();

  const query = `
    INSERT INTO stock_in 
    (barcode, product_id, product_name, sku, category, warehouse, quantity, unit, 
     supplier, invoice, batch, expiry, location, remarks, created_at) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;

  const values = [
    barcode,
    productId,
    productName || null,
    sku || null,
    category || null,
    warehouse,
    Number(quantity),
    unit || 'kg',
    supplier,
    invoice,
    batch || null,
    expiry || null,
    location || null,
    remarks || null
  ];

  db.query(query, values, async (err, result) => {
    if (err) {
      console.error("❌ Error creating stock in:", err);
      return res.status(500).json({ error: err.message });
    }

    // 🔥 Notify all connected clients that stock has been updated
    io.emit("stockUpdated");

    await logAudit({
      user: req.user || "System",
      action: "CREATE",
      module: "STOCK",
      page: "Stock In",
      description: `Added stock in: ${quantity} ${unit} of ${productName} from ${supplier} (Invoice: ${invoice})`
    });

    res.status(201).json({
      id: result.insertId,
      barcode: barcode,
      message: "Stock in entry created successfully"
    });
  });
});

// UPDATE stock-in entry
router.put("/stock-in/:id", (req, res) => {
  const { id } = req.params;
  const {
    productId,
    productName,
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
    remarks
  } = req.body;

  const query = `
    UPDATE stock_in 
    SET product_id = ?, product_name = ?, sku = ?, category = ?, 
        warehouse = ?, quantity = ?, unit = ?, supplier = ?, 
        invoice = ?, batch = ?, expiry = ?, location = ?, remarks = ?
    WHERE id = ?
  `;

  const values = [
    productId,
    productName,
    sku,
    category,
    warehouse,
    Number(quantity),
    unit,
    supplier,
    invoice,
    batch,
    expiry,
    location,
    remarks,
    id
  ];

  db.query(query, values, async (err, result) => {
    if (err) {
      console.error("❌ Error updating stock in:", err);
      return res.status(500).json({ error: err.message });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Stock in entry not found" });
    }

    // 🔥 Notify all connected clients that stock has been updated
    io.emit("stockUpdated");

    await logAudit({
      user: req.user || "System",
      action: "UPDATE",
      module: "STOCK",
      page: "Stock In",
      description: `Updated stock in entry ID: ${id}`
    });

    res.json({ message: "Stock in entry updated successfully" });
  });
});

// DELETE stock-in entry with FK error handling
router.delete("/stock-in/:id", (req, res) => {
  const { id } = req.params;

  db.query("SELECT product_name, quantity FROM stock_in WHERE id = ?", [id], async (err, stockResult) => {
    if (err) {
      console.error("❌ Error fetching stock in entry:", err);
      return res.status(500).json({ error: err.message });
    }

    const stockDetails = stockResult?.[0] || null;

    db.query("DELETE FROM stock_in WHERE id = ?", [id], async (err, result) => {
      if (err) {
        if (err.code === "ER_ROW_IS_REFERENCED_2") {
          return res.status(409).json({
            message: "This stock-in entry is referenced and cannot be deleted"
          });
        }
        console.error("❌ Error deleting stock in:", err);
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Stock in entry not found" });
      }

      // 🔥 Notify all connected clients that stock has been updated
      io.emit("stockUpdated");

      await logAudit({
        user: req.user || "System",
        action: "DELETE",
        module: "STOCK",
        page: "Stock In",
        description: stockDetails
          ? `Deleted stock in: ${stockDetails.quantity} of ${stockDetails.product_name}`
          : `Deleted stock in entry ID: ${id}`
      });

      res.json({ message: "Stock in entry deleted successfully" });
    });
  });
});

// GET stock-in entries by product
router.get("/stock-in/product/:productId", (req, res) => {
  const { productId } = req.params;

  db.query(
    "SELECT * FROM stock_in WHERE product_id = ? ORDER BY created_at DESC",
    [productId],
    (err, result) => {
      if (err) {
        console.error("❌ Error fetching stock in by product:", err);
        return res.status(500).json({ error: err.message });
      }

      const formatted = result.map(row => ({
        ...row,
        date: row.created_at ? new Date(row.created_at).toISOString().split('T')[0] : null
      }));

      res.json(formatted);
    }
  );
});

// GET stock-in entries by supplier
router.get("/stock-in/supplier/:supplier", (req, res) => {
  const { supplier } = req.params;

  db.query(
    "SELECT * FROM stock_in WHERE supplier = ? ORDER BY created_at DESC",
    [supplier],
    (err, result) => {
      if (err) {
        console.error("❌ Error fetching stock in by supplier:", err);
        return res.status(500).json({ error: err.message });
      }

      const formatted = result.map(row => ({
        ...row,
        date: row.created_at ? new Date(row.created_at).toISOString().split('T')[0] : null
      }));

      res.json(formatted);
    }
  );
});

// GET stock-in entries by warehouse
router.get("/stock-in/warehouse/:warehouse", (req, res) => {
  const { warehouse } = req.params;

  db.query(
    "SELECT * FROM stock_in WHERE warehouse = ? ORDER BY created_at DESC",
    [warehouse],
    (err, result) => {
      if (err) {
        console.error("❌ Error fetching stock in by warehouse:", err);
        return res.status(500).json({ error: err.message });
      }

      const formatted = result.map(row => ({
        ...row,
        date: row.created_at ? new Date(row.created_at).toISOString().split('T')[0] : null
      }));

      res.json(formatted);
    }
  );
});

// GET stock-in entries by date range
router.get("/stock-in/range", (req, res) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ message: "Start date and end date are required" });
  }

  db.query(
    "SELECT * FROM stock_in WHERE DATE(created_at) BETWEEN ? AND ? ORDER BY created_at DESC",
    [startDate, endDate],
    (err, result) => {
      if (err) {
        console.error("❌ Error fetching stock in by date range:", err);
        return res.status(500).json({ error: err.message });
      }

      const formatted = result.map(row => ({
        ...row,
        date: row.created_at ? new Date(row.created_at).toISOString().split('T')[0] : null
      }));

      res.json(formatted);
    }
  );
});

// ======================
// STOCK OUT
// ======================

// GET all stock-out entries
router.get("/stock-out", (req, res) => {
  const query = `
    SELECT *
    FROM stock_out
    ORDER BY created_at DESC
  `;

  db.query(query, (err, result) => {
    if (err) {
      console.error("❌ Stock out fetch error:", err);
      return res.status(500).json({ error: err.message });
    }

    const formatted = result.map(row => ({
      id: row.id,
      productId: row.product_id,
      productName: row.product_name,
      sku: row.sku,
      category: row.category,
      brand: row.brand,
      warehouse: row.warehouse,
      quantity: row.quantity,
      unit: row.unit,
      reason: row.reason,
      batch: row.batch,
      invoice: row.invoice,
      remarks: row.remarks,
      created_at: row.created_at
    }));

    res.json(formatted);
  });
});

// CREATE stock-out entry
router.post("/stock-out", async (req, res) => {
  const {
    productId,
    productName,
    sku,
    category,
    brand,
    warehouse,
    quantity,
    unit,
    reason,
    reference,
    batch,
    invoice,
    remarks
  } = req.body;

  if (!productId || !warehouse || !quantity || !reason) {
    return res.status(400).json({
      message: "Product, warehouse, quantity, and reason are required"
    });
  }

  const query = `
    INSERT INTO stock_out
(product_id, product_name, sku, category, brand, warehouse, quantity, unit, reason, reference, batch, invoice, remarks, created_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;

  const values = [
    productId,
    productName,
    sku,
    category,
    brand || null,
    warehouse,
    quantity,
    unit || "kg",
    reason,
    reference || null,
    batch || null,
    invoice || null,
    remarks || null
  ];

  db.query(query, values, async (err, result) => {
    if (err) {
      console.error("❌ Stock out insert error:", err);
      return res.status(500).json({ error: err.message });
    }

    // 🔥 Notify all connected clients that stock has been updated
    io.emit("stockUpdated");

    await logAudit({
      user: req.user || "System",
      action: "CREATE",
      module: "STOCK",
      page: "Stock Out",
      description: `Stock out: ${quantity} ${unit} of ${productName} (Reason: ${reason})`
    });

    res.status(201).json({
      id: result.insertId,
      message: "Stock out created successfully"
    });
  });
});

// GET single stock-out by ID
router.get("/stock-out/:id", (req, res) => {
  const { id } = req.params;

  const query = `
    SELECT *
    FROM stock_out
    WHERE id = ?
  `;

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("❌ Error fetching stock out:", err);
      return res.status(500).json({ error: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ message: "Stock out entry not found" });
    }

    const row = result[0];
    const formatted = {
      id: row.id,
      productId: row.product_id,
      productName: row.product_name,
      sku: row.sku,
      category: row.category,
      brand: row.brand,
      warehouse: row.warehouse,
      quantity: row.quantity,
      unit: row.unit,
      reason: row.reason,
      reference: row.reference,
      batch: row.batch,
      invoice: row.invoice,
      remarks: row.remarks,
      date: row.created_at ? new Date(row.created_at).toISOString().split('T')[0] : null
    };

    res.json(formatted);
  });
});

// UPDATE stock-out entry
router.put("/stock-out/:id", (req, res) => {
  const { id } = req.params;
  const {
    productId,
    productName,
    sku,
    category,
    brand,
    warehouse,
    quantity,
    unit,
    reason,
    reference,
    batch,
    invoice,
    remarks
  } = req.body;

  const query = `
    UPDATE stock_out 
    SET product_id = ?, product_name = ?, sku = ?, category = ?, brand = ?,
        warehouse = ?, quantity = ?, unit = ?, reason = ?, 
        reference = ?, batch = ?, invoice = ?, remarks = ?
    WHERE id = ?
  `;

  const values = [
    productId,
    productName,
    sku,
    category,
    brand,
    warehouse,
    quantity,
    unit,
    reason,
    reference,
    batch,
    invoice,
    remarks,
    id
  ];

  db.query(query, values, async (err, result) => {
    if (err) {
      console.error("❌ Error updating stock out:", err);
      return res.status(500).json({ error: err.message });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Stock out entry not found" });
    }

    // 🔥 Notify all connected clients that stock has been updated
    io.emit("stockUpdated");

    await logAudit({
      user: req.user || "System",
      action: "UPDATE",
      module: "STOCK",
      page: "Stock Out",
      description: `Updated stock out entry ID: ${id}`
    });

    res.json({ message: "Stock out entry updated successfully" });
  });
});

// DELETE stock-out entry with FK error handling
router.delete("/stock-out/:id", (req, res) => {
  const { id } = req.params;

  db.query("SELECT product_name, quantity FROM stock_out WHERE id = ?", [id], async (err, stockResult) => {
    if (err) {
      console.error("❌ Error fetching stock out entry:", err);
      return res.status(500).json({ error: err.message });
    }

    const stockDetails = stockResult?.[0] || null;

    db.query("DELETE FROM stock_out WHERE id = ?", [id], async (err, result) => {
      if (err) {
        if (err.code === "ER_ROW_IS_REFERENCED_2") {
          return res.status(409).json({
            message: "This stock-out entry is referenced and cannot be deleted"
          });
        }
        console.error("❌ Error deleting stock out:", err);
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Stock out entry not found" });
      }

      // 🔥 Notify all connected clients that stock has been updated
      io.emit("stockUpdated");

      await logAudit({
        user: req.user || "System",
        action: "DELETE",
        module: "STOCK",
        page: "Stock Out",
        description: stockDetails
          ? `Deleted stock out: ${stockDetails.quantity} of ${stockDetails.product_name}`
          : `Deleted stock out entry ID: ${id}`
      });

      res.json({ message: "Stock out entry deleted successfully" });
    });
  });
});

// ======================
// EXPIRY ALERTS
// ======================
router.get("/expiry-alerts", (req, res) => {

  const query = `
  SELECT
    si.id,
    p.sku,
    p.name AS product,
    si.batch,
    si.quantity,
    si.expiry,
    p.unit
  FROM stock_in si
  JOIN products p ON p.id = si.product_id
  WHERE si.expiry IS NOT NULL
  AND si.expiry <= CURDATE() + INTERVAL 30 DAY
  ORDER BY si.expiry ASC
  `;

  db.query(query, (err, result) => {
    if (err) {
      console.error("Expiry alerts error:", err);
      return res.status(500).json({ error: err.message });
    }

    res.json(result);
  });

});

return router;
}