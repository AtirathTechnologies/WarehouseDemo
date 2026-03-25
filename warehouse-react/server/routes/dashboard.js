import express from "express";
import { db } from "../db.js";

const router = express.Router();


// ==========================
// GET DASHBOARD STATS
// ==========================
router.get("/stats", async (req, res) => {

  try {

    const [[products]] = await db.promise().query(
      "SELECT COUNT(*) as totalProducts FROM products"
    );

    const [[lowStock]] = await db.promise().query(
      "SELECT COUNT(*) as lowStock FROM products WHERE stock <= minStock"
    );

    const [[todayIn]] = await db.promise().query(
      "SELECT COUNT(*) as todayIn FROM stock_in WHERE DATE(created_at)=CURDATE()"
    );

    const [[todayOut]] = await db.promise().query(
      "SELECT COUNT(*) as todayOut FROM stock_out WHERE DATE(created_at)=CURDATE()"
    );

    const [[stockValue]] = await db.promise().query(
      "SELECT SUM(stock * 10) as stockValue FROM products"
    );

    res.json({
      totalProducts: products.totalProducts,
      lowStock: lowStock.lowStock,
      todayIn: todayIn.todayIn,
      todayOut: todayOut.todayOut,
      stockValue: stockValue.stockValue || 0
    });

  }
  catch (err) {

    console.error(err);
    res.status(500).json({ error: err.message });

  }

});


// ==========================
// GET RECENT ACTIVITIES
// ==========================
router.get("/activities", async (req, res) => {

  try {

    const [result] = await db.promise().query(`
      SELECT 
        action,
        description,
        created_at as createdAt
      FROM audit_logs
      ORDER BY created_at DESC
      LIMIT 10
    `);

    res.json(result);

  }
  catch (err) {

    console.error(err);
    res.status(500).json({ error: err.message });

  }

});


export default router;